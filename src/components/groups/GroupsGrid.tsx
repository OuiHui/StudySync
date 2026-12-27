import { Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CreateGroupDialog } from '@/components/groups/CreateGroupDialog';
import { GroupInfo } from '@/hooks/useUserGroups';
import { GroupCard } from './GroupCard';

interface GroupsGridProps {
  filteredGroups: GroupInfo[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  isAnonymousUser: boolean;
  currentUserId?: string;
  openGroupPage: (groupId: string) => void;
  openGroupSettings: (group: GroupInfo) => void;
  openChat: (groupName: string, groupId: string) => void;
  openGroupDetails: (group: GroupInfo) => void;
  handleJoinGroup: (groupId: string) => void;
  handleLeaveGroup: (groupId: string) => void;
  handleCreateGroup: () => void;
}

export const GroupsGrid = ({
  filteredGroups,
  loading,
  error,
  searchTerm,
  isAnonymousUser,
  currentUserId,
  openGroupPage,
  openGroupSettings,
  openChat,
  handleCreateGroup,
}: GroupsGridProps) => {

  return (
    <div>
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-border border-t-brand rounded-full animate-spin" />
          <p className="mt-3 text-sm text-muted-foreground">Loading your groups…</p>
        </div>
      ) : error ? (
        <div className="bg-card border border-border rounded-xl flex flex-col items-center justify-center py-14 px-6 text-center">
          <div className="w-10 h-10 bg-destructive/10 text-destructive rounded-lg flex items-center justify-center mb-3">
            <Users className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-destructive mb-1">{error}</p>
          <p className="text-sm text-muted-foreground mb-4">Something went wrong loading your groups</p>
          <Button onClick={() => window.location.reload()} variant="outline" size="sm" className="rounded-lg">
            Try Again
          </Button>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="bg-card border border-border rounded-xl flex flex-col items-center justify-center py-14 px-6 text-center">
          <div className="w-10 h-10 bg-muted text-muted-foreground rounded-lg flex items-center justify-center mb-3">
            <Users className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-foreground mb-1">
            {searchTerm
              ? 'No groups match your search'
              : isAnonymousUser
                ? 'No public groups available'
                : 'No study groups yet'
            }
          </h3>
          <p className="text-sm text-muted-foreground mb-5 max-w-sm">
            {searchTerm
              ? 'Try adjusting your search terms or filters.'
              : isAnonymousUser
                ? 'Sign up or log in to create and join study groups with other students.'
                : 'Create your first group or browse available groups to get started.'
            }
          </p>
          {!searchTerm && !isAnonymousUser && (
            <CreateGroupDialog onGroupCreated={handleCreateGroup} />
          )}
          {isAnonymousUser && (
            <div className="flex gap-2">
              <Button onClick={() => window.location.href = '/auth'} size="sm" className="bg-brand hover:bg-brand-hover text-primary-foreground rounded-lg">
                Sign Up
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.location.href = '/auth'} className="rounded-lg">
                Log In
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGroups.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              isMyGroupPage={true}
              currentUserId={currentUserId}
              onClick={() => openGroupPage(group.id)}
              openGroupSettings={openGroupSettings}
              openChat={openChat}
            />
          ))}
        </div>
      )}
    </div>
  );
};
