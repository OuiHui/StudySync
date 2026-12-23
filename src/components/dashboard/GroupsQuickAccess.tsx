import { Users, Lock, Globe, Crown, ArrowRight, MessageSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useUserGroups, GroupInfo } from '@/hooks/useUserGroups';

interface GroupsQuickAccessProps {
  onNavigate?: (tab: string) => void;
  title?: string;
  maxItems?: number;
}

type GroupWithMax = GroupInfo & { max_members?: number | null };

export const GroupsQuickAccess = ({
  onNavigate,
  title = 'Active Study Groups',
  maxItems = 4,
}: GroupsQuickAccessProps) => {
  const { user } = useAuth();
  const { studyGroups, loading } = useUserGroups();

  const displayedGroups = (studyGroups as GroupWithMax[]).slice(0, maxItems);

  const hasUnreadMessage = (group: GroupWithMax) => {
    const latest = group.latest_message as { id?: string; sender_id?: string } | null | undefined;
    if (!latest?.id || !user?.id) return false;
    try {
      const lastReadId = localStorage.getItem(`studysync_chat_last_read_${group.id}`);
      return lastReadId !== latest.id && latest.sender_id !== user.id;
    } catch {
      return false;
    }
  };

  return (
    <Card className="border border-border/80 bg-card text-card-foreground shadow-lg shadow-black/20 rounded-2xl h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
          <Users size={18} className="text-violet-700 dark:text-violet-300" />
          {title}
        </CardTitle>
        {onNavigate && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('groups')}
            className="text-xs font-medium text-violet-700 dark:text-violet-300 hover:text-violet-800 dark:hover:text-violet-200 h-8 px-2"
          >
            View all <ArrowRight size={13} className="ml-1" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between">
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-muted/40 animate-pulse" />
            ))}
          </div>
        ) : displayedGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center rounded-xl border border-dashed border-border bg-muted/20">
            <Users size={22} className="text-slate-400 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No study groups yet</p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Join a public group or create one with friends
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedGroups.map((group) => {
              const isAdmin = group.user_role === 'admin' || (user?.id && group.created_by === user.id);
              const isUnread = hasUnreadMessage(group);
              const capacity = group.max_members ? `${group.members}/${group.max_members}` : `${group.members}`;

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onNavigate?.(`groups?groupId=${group.id}`)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-muted/30 border border-border/70 hover:border-brand/40 hover:bg-muted/60 transition-colors text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                        {group.name}
                      </p>
                      {isAdmin && (
                        <Crown
                          size={13}
                          className="text-amber-500 fill-amber-500 shrink-0"
                          aria-label="Group admin"
                        />
                      )}
                      {isUnread && (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-violet-500/15 text-violet-800 dark:text-violet-300 shrink-0"
                          title="Unread group message"
                        >
                          <MessageSquare size={10} /> New
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md font-medium bg-blue-500/15 text-blue-800 dark:text-blue-300">
                        {group.subject}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                        {capacity} members
                      </span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 border ${
                      group.is_public
                        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/25'
                        : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/25'
                    }`}
                  >
                    {group.is_public ? <Globe size={10} /> : <Lock size={10} />}
                    {group.is_public ? 'Public' : 'Private'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
