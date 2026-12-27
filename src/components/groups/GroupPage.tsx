import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQueryClient } from '@tanstack/react-query';
import { ChatPopup } from '@/components/chat/ChatPopup';
import { CollaborativeNotes } from '@/components/notes/CollaborativeNotes';
import { GroupSettingsDialog } from '@/components/groups/GroupSettingsDialog';
import { StudySessionsService, StudyGroupsService } from '@/services/database';
import { useAuth } from '@/contexts/AuthContext';
import { useGroupData } from '@/hooks/useGroupData';
import { PageTabs } from '@/components/common/navigation/PageTabs';
import { GroupPageHeader } from './GroupPageHeader';
import { GroupSessionsTab } from './GroupSessionsTab';
import { GroupMembersTab } from './GroupMembersTab';
import { TransferAdminModal } from './settings/TransferAdminModal';

interface GroupPageProps {
  groupId: string;
  onBack: () => void;
  onUpdateEnrollment?: (groupId: string, enrolled: boolean) => void;
}

export const GroupPage = ({ groupId, onBack, onUpdateEnrollment }: GroupPageProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [chatOpen, setChatOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'sessions';

  const setActiveTab = (tab: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', tab);
    setSearchParams(nextParams);
  };

  const [enrolledOverride, setEnrolledOverride] = useState<boolean | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [transferAdminOpen, setTransferAdminOpen] = useState(false);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(true);

  // Load group invitations to check if user is invited
  useEffect(() => {
    const loadInvites = async () => {
      if (!user || !groupId) return;
      try {
        setLoadingInvites(true);
        const invites = await StudyGroupsService.getGroupInvitations(groupId);
        setInvitations(invites);
      } catch (err) {
        console.error('Error fetching group invitations:', err);
      } finally {
        setLoadingInvites(false);
      }
    };
    loadInvites();
  }, [groupId, user]);

  const { group, members, sessions, loading, error } = useGroupData(groupId);

  // Derive enrolled from live DB members; local override used for instant feedback
  const isMember = user ? members.some((m: any) => m.id === user.id) : false;
  const enrolled = enrolledOverride !== null ? enrolledOverride : isMember;

  // Derive attending sessions from live DB data instead of local state
  const attendingSessions = useMemo(() => {
    if (!user) return [];
    return sessions
      .filter(s => s.session_participants?.some((p: any) => p.user_id === user.id))
      .map(s => s.id);
  }, [sessions, user]);

  const executeLeaveGroup = async (newAdminId?: string) => {
    try {
      const result: any = await StudyGroupsService.leaveGroup(groupId, newAdminId);
      setEnrolledOverride(false);
      onUpdateEnrollment?.(groupId, false);
      setTransferAdminOpen(false);
      queryClient.invalidateQueries({ queryKey: ['user-groups'] });
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      if (result?.deletedGroup) {
        onBack();
      }
    } catch (err) {
      console.error('Error leaving group:', err);
    }
  };

  const handleLeaveGroup = async () => {
    const userMember = members.find((m: any) => m.id === user?.id);
    const isAdmin = group?.created_by === user?.id || userMember?.role === 'admin';
    const otherMembers = members.filter((m: any) => m.id !== user?.id);

    if (isAdmin && otherMembers.length > 0) {
      setTransferAdminOpen(true);
    } else {
      await executeLeaveGroup();
    }
  };

  const handleJoinGroup = async () => {
    try {
      await StudyGroupsService.joinGroup(groupId);
      setEnrolledOverride(true);
      onUpdateEnrollment?.(groupId, true);
      queryClient.invalidateQueries({ queryKey: ['user-groups'] });
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    } catch (err) {
      console.error('Error joining group:', err);
    }
  };

  const handleAttendSession = async (sessionId: string) => {
    try {
      await StudySessionsService.planToAttendSession(sessionId);
      await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      window.dispatchEvent(new CustomEvent('sessionAttendanceChanged', {
        detail: { sessionId, groupName: group?.name, attending: true }
      }));
    } catch (err) {
      console.error('Error attending session:', err);
    }
  };

  const handleCancelSession = async (sessionId: string) => {
    try {
      await StudySessionsService.leaveSession(sessionId);
      await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      window.dispatchEvent(new CustomEvent('sessionAttendanceChanged', {
        detail: { sessionId, groupName: group?.name, attending: false }
      }));
    } catch (err) {
      console.error('Error cancelling session attendance:', err);
    }
  };

  if (loading || loadingInvites) {
    return (
      <div className="flex justify-center items-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        <span className="ml-2.5 text-sm text-muted-foreground">Loading group...</span>
      </div>
    );
  }

  if (error) {
    return <div className="text-center py-16"><p className="text-sm text-destructive">{error}</p></div>;
  }

  if (!group) return null;

  const isCreator = group.created_by === user?.id;
  const isInvited = invitations.some(inv => inv.invited_user_id === user?.id && inv.status === 'pending');
  const hasAccess = group.is_public !== false || enrolled || isCreator || isInvited;



  const showInvitePrompt = group.is_public === false && !enrolled && !isCreator && isInvited;

  const handleAcceptInvite = async () => {
    try {
      await StudyGroupsService.acceptGroupInvitation(groupId);
      setEnrolledOverride(true);
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      queryClient.invalidateQueries({ queryKey: ['user-groups'] });
      const invites = await StudyGroupsService.getGroupInvitations(groupId);
      setInvitations(invites);
    } catch (err) {
      console.error('Error accepting group invitation:', err);
    }
  };

  const handleDeclineInvite = async () => {
    try {
      await StudyGroupsService.declineGroupInvitation(groupId);
      onBack();
    } catch (err) {
      console.error('Error declining group invitation:', err);
    }
  };

  return (
    <div className="space-y-6">
      <GroupPageHeader 
        group={group} 
        enrolled={enrolled} 
        onBack={onBack} 
        chatOpen={chatOpen}
        onChatToggle={() => setChatOpen(prev => !prev)}
        onSettingsOpen={() => setSettingsOpen(true)} 
        onLeaveGroup={handleLeaveGroup} 
        onJoinGroup={handleJoinGroup} 
        members={members}
      />
      
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          {!hasAccess ? (
            <div className="bg-card border border-border rounded-xl p-10 text-center space-y-3">
              <div className="mx-auto w-10 h-10 bg-muted text-muted-foreground rounded-lg flex items-center justify-center">
                <Lock size={18} />
              </div>
              <h3 className="text-base font-semibold text-foreground">Private Group</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                This group is invite-only. You need an invitation from a member to view its sessions, notes, members, and chat.
              </p>
            </div>
          ) : showInvitePrompt ? (
            <div className="bg-card border border-border rounded-xl p-8 text-center space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-foreground">You've been invited to join</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  Accept this invitation to access shared sessions, collaborative notes, and group chat.
                </p>
              </div>
              <div className="flex justify-center gap-2">
                <Button onClick={handleDeclineInvite} variant="outline" size="sm" className="rounded-lg border-border text-muted-foreground hover:text-destructive hover:border-destructive/40">
                  Decline
                </Button>
                <Button onClick={handleAcceptInvite} size="sm" className="rounded-lg bg-brand hover:bg-brand-hover text-primary-foreground font-medium">
                  Accept Invitation
                </Button>
              </div>
            </div>
          ) : (
            <>
              <PageTabs
                tabs={[
                  { id: 'sessions', label: 'Sessions', count: sessions.length },
                  { id: 'notes', label: 'Notes' },
                  { id: 'members', label: 'Members', count: members.length },
                ]}
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />

              {activeTab === 'sessions' && (
                <GroupSessionsTab sessions={sessions} attendingSessions={attendingSessions} onAttendSession={handleAttendSession} onCancelSession={handleCancelSession} />
              )}
              {activeTab === 'notes' && <CollaborativeNotes groupId={group.id} groupName={group.name} />}
              {activeTab === 'members' && <GroupMembersTab members={members} groupId={group.id} group={group} />}
            </>
          )}
        </div>

        {chatOpen && hasAccess && !showInvitePrompt && (
          <div className="w-full lg:w-80 xl:w-96 shrink-0 sticky top-6 bg-card border border-border rounded-xl h-[600px] overflow-hidden">
            <ChatPopup isOpen={chatOpen} onClose={() => setChatOpen(false)} groupName={group.name} groupId={group.id} isInline={true} />
          </div>
        )}
      </div>

      <GroupSettingsDialog
        group={group}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onGroupUpdated={() => {
          queryClient.invalidateQueries({ queryKey: ['group', groupId] });
          queryClient.invalidateQueries({ queryKey: ['user-groups'] });
        }}
        onGroupDeleted={onBack}
      />

      <TransferAdminModal
        show={transferAdminOpen}
        onClose={() => setTransferAdminOpen(false)}
        groupName={group?.name || 'Group'}
        members={members}
        currentUserId={user?.id}
        onConfirmLeave={executeLeaveGroup}
      />
    </div>
  );
};
