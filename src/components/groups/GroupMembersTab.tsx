import { useState, useEffect } from 'react';
import { Users, ChevronRight, UserPlus, UserMinus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfileModal } from '@/contexts/UserProfileModalContext';
import { FriendsService, StudyGroupsService } from '@/services/database';
import { InviteFriendsDialog } from '../friends/InviteFriendsDialog';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isValidImageUrl } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const GroupMembersTab = ({
  members,
  groupId,
  group
}: {
  members: any[];
  groupId: string;
  group?: any;
}) => {
  const { user } = useAuth();
  const { openProfile } = useUserProfileModal();
  const queryClient = useQueryClient();
  const [friendships, setFriendships] = useState<Record<string, 'friends' | 'pending' | 'none'>>({});
  const [inviteOpen, setInviteOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<any | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    setRemovingId(memberToRemove.id);
    try {
      await StudyGroupsService.removeMember(groupId, memberToRemove.id);
      toast.success(`${memberToRemove.name} has been removed from the group.`);
      await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    } catch (err) {
      console.error('Error removing member:', err);
      toast.error('Failed to remove member. Please try again.');
    } finally {
      setRemovingId(null);
      setMemberToRemove(null);
    }
  };

  useEffect(() => {
    if (!user) return;

    Promise.all([
      FriendsService.getUserFriends(),
      FriendsService.getFriendRequests(),
      FriendsService.getSentFriendRequests()
    ]).then(([friends, received, sent]) => {
      const statusMap: Record<string, 'friends' | 'pending' | 'none'> = {};
      friends.forEach(f => { statusMap[f.user_id] = 'friends'; });
      received.forEach(r => { statusMap[r.user_id] = 'pending'; });
      sent.forEach((s: any) => { statusMap[s.friend_id || s.user_id] = 'pending'; });
      setFriendships(statusMap);
    }).catch(err => {
      console.error("Error loading friendships for group members tab:", err);
    });
  }, [user]);

  if (members.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl py-12 px-6 text-center space-y-2.5">
        <div className="mx-auto w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
          <Users size={18} />
        </div>
        <p className="text-sm text-muted-foreground">No members found</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground tabular-nums">
          {members.length} {members.length === 1 ? 'member' : 'members'}
        </p>
        <Button
          onClick={() => setInviteOpen(true)}
          className="h-8 rounded-lg bg-brand hover:bg-brand-hover text-primary-foreground font-medium gap-1.5"
          size="sm"
        >
          <UserPlus size={14} />
          <span>Invite Friends</span>
        </Button>
      </div>

      <div className="bg-card border border-border rounded-xl divide-y divide-border overflow-hidden">
        {members.map((member) => {
          const isCurrentUser = user?.id === member.id;
          const isAdmin = member.role === 'admin' || member.id === group?.created_by;
          const initials = (member.name || '?')
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
          const friendshipStatus = friendships[member.id] || 'none';

          const currentUserMember = members.find(m => m.id === user?.id);
          const isCreator = group?.created_by === user?.id;
          const isUserAdmin = currentUserMember?.role === 'admin' || isCreator;

          const canRemoveMember = isUserAdmin &&
            !isCurrentUser &&
            member.id !== group?.created_by &&
            (isCreator || member.role !== 'admin');

          const isRemovingThisMember = removingId === member.id;

          return (
            <div
              key={member.id}
              onClick={() => !isCurrentUser && openProfile(member.id)}
              className={`group flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                isCurrentUser ? '' : 'cursor-pointer hover:bg-muted/35'
              }`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {member.avatar && isValidImageUrl(member.avatar) ? (
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-border/50"
                  />
                ) : (
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-xs font-medium ${
                      isCurrentUser
                        ? 'bg-brand/15 text-brand'
                        : 'bg-muted text-foreground/80'
                    }`}
                  >
                    {initials}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground truncate">
                      {member.name}
                    </span>

                    {isCurrentUser && (
                      <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-brand/10 text-brand">
                        You
                      </span>
                    )}
                    {!isCurrentUser && friendshipStatus === 'friends' && (
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        Friend
                      </span>
                    )}
                    {!isCurrentUser && friendshipStatus === 'pending' && (
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-xs capitalize ${
                    isAdmin
                      ? 'font-medium text-foreground/80 bg-muted px-2 py-0.5 rounded-md'
                      : 'text-muted-foreground'
                  }`}
                >
                  {isAdmin ? 'Admin' : member.role || 'Member'}
                </span>

                {!isCurrentUser && (
                  <div className="flex items-center gap-1">
                    {canRemoveMember && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                        disabled={removingId !== null}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMemberToRemove(member);
                        }}
                        title={`Remove ${member.name} from group`}
                      >
                        {isRemovingThisMember ? (
                          <Loader2 size={14} className="animate-spin text-destructive" />
                        ) : (
                          <UserMinus size={14} />
                        )}
                      </Button>
                    )}
                    <ChevronRight
                      size={15}
                      className="text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <InviteFriendsDialog
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        type="group"
        id={groupId}
      />

      <AlertDialog open={memberToRemove !== null} onOpenChange={(open) => !open && setMemberToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Member?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove <strong>{memberToRemove?.name}</strong> from the study group? This will revoke their access to shared resources, collaborative notes, and group chat.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveMember}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
