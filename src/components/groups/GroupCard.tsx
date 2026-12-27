import { useState, useEffect } from 'react';
import { Users, Settings, BookOpen, MessageSquare, Calendar, Globe, Lock, ArrowRight, Calculator, Atom, Code, Music, Camera, Heart, Star, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { isValidImageUrl } from '@/lib/utils';

interface GroupCardProps {
  group: any;
  isMyGroupPage: boolean;
  currentUserId?: string;
  onClick: () => void;
  openGroupSettings?: (group: any) => void;
  openChat?: (groupName: string, groupId: string) => void;
  onJoinGroup?: () => void;
}

export const GroupCard = ({
  group,
  isMyGroupPage,
  currentUserId,
  onClick,
  openGroupSettings,
  openChat,
  onJoinGroup
}: GroupCardProps) => {
  const [isUnread, setIsUnread] = useState(false);
  const [hasRequested, setHasRequested] = useState(false);

  useEffect(() => {
    const requested = localStorage.getItem(`studysync_group_request_${group.id}`) === 'true';
    setHasRequested(requested);
  }, [group.id]);

  const handleJoin = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onJoinGroup) {
      onJoinGroup();
    }
  };

  const handleRequest = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("You must be logged in to request an invite");
        return;
      }

      const { error } = await supabase
        .from('group_invitations' as any)
        .insert({
          group_id: group.id,
          invited_user_id: group.created_by,
          invited_by_id: session.user.id,
          status: 'pending',
          is_request: true
        });

      if (error) {
        if (error.message.includes('unique')) {
          toast.info("You have already requested to join this group.");
          localStorage.setItem(`studysync_group_request_${group.id}`, 'true');
          setHasRequested(true);
          return;
        }
        throw error;
      }

      localStorage.setItem(`studysync_group_request_${group.id}`, 'true');
      setHasRequested(true);
      toast.success("Join request sent to the group administrator!");
    } catch (err: any) {
      console.error("Error requesting group invite:", err);
      toast.error(err.message || "Failed to send join request");
    }
  };

  const groupCreatorId = group.created_by;
  const userRole = group.user_role || group.role;
  const isCreator = currentUserId && groupCreatorId && currentUserId === groupCreatorId;
  const isAdminRole = userRole === 'admin';
  const isAdmin = isCreator || isAdminRole;

  useEffect(() => {
    if (isMyGroupPage && group.latest_message) {
      const lastReadId = localStorage.getItem(`studysync_chat_last_read_${group.id}`);
      const hasNewMessage = lastReadId !== group.latest_message.id;
      const isNotSentByCurrentUser = group.latest_message.sender_id !== currentUserId;
      setIsUnread(hasNewMessage && isNotSentByCurrentUser);
    } else {
      setIsUnread(false);
    }
  }, [group.latest_message, group.id, isMyGroupPage, currentUserId]);

  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      Users, BookOpen, Calculator, Atom, Code, Globe, Music, Camera, Heart, Star, Zap
    };
    return iconMap[iconName] || BookOpen;
  };

  const renderGroupIcon = (iconValue: string, size: number = 18, className: string = "text-foreground") => {
    if (isValidImageUrl(iconValue)) {
      return (
        <img
          src={iconValue}
          alt="Group icon"
          className="w-full h-full object-cover rounded-lg"
        />
      );
    }
    const IconComponent = getIconComponent(iconValue);
    return <IconComponent size={size} className={className} />;
  };

  const getIconTone = (colorStr: string) => {
    const color = (colorStr || '').toLowerCase();
    if (color.includes('purple')) return { bg: 'bg-purple-500/10', text: 'text-purple-600 dark:text-purple-400' };
    if (color.includes('blue') || color.includes('indigo') || color.includes('cyan')) return { bg: 'bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400' };
    if (color.includes('green') || color.includes('emerald') || color.includes('teal')) return { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400' };
    if (color.includes('red') || color.includes('rose') || color.includes('pink')) return { bg: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400' };
    if (color.includes('orange') || color.includes('amber') || color.includes('yellow')) return { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400' };
    return { bg: 'bg-muted', text: 'text-foreground/80' };
  };

  const iconTone = getIconTone(group.color);
  const latestMessageText = group.latest_message ? group.latest_message.content : 'No recent activity';

  return (
    <div
      className="group/card bg-card text-card-foreground border border-border rounded-xl p-5 hover:border-foreground/20 transition-colors flex flex-col justify-between cursor-pointer"
      onClick={onClick}
    >
      <div>
        {/* Icon & visibility */}
        <div className="flex items-start justify-between gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden ${isValidImageUrl(group.icon) ? 'bg-muted border border-border/60' : iconTone.bg}`}>
            {renderGroupIcon(group.icon, 18, iconTone.text)}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              {group.is_public ? (
                <>
                  <Globe size={12} />
                  <span>Public</span>
                </>
              ) : (
                <>
                  <Lock size={12} />
                  <span>Private</span>
                </>
              )}
            </span>

            {isMyGroupPage && isAdmin && openGroupSettings && (
              <button
                type="button"
                className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  openGroupSettings(group);
                }}
                title="Group Settings"
              >
                <Settings size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Title & Subject */}
        <div className="mt-4 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h3
              className="text-base font-semibold tracking-tight text-foreground group-hover/card:text-brand transition-colors truncate"
              title={group.name}
            >
              {group.name}
            </h3>
            {isCreator && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                Owner
              </span>
            )}
          </div>

          {group.subject && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate" title={group.subject}>
              {group.subject}
            </p>
          )}
        </div>

        {/* Description */}
        {group.description ? (
          <p
            className="text-sm text-muted-foreground mt-3 line-clamp-2 leading-relaxed break-words"
            title={group.description}
          >
            {group.description}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground/60 mt-3 leading-relaxed">
            No description yet
          </p>
        )}
      </div>

      <div>
        {/* Stats Row */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-5 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Users size={13} />
            <span>{group.members} {group.members === 1 ? 'member' : 'members'}</span>
          </span>
          <span className="text-border" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Calendar size={13} />
            <span>{group.sessions ?? 0} {group.sessions === 1 ? 'session' : 'sessions'}</span>
          </span>
        </div>

        {/* Chat Activity Row (My Groups only) */}
        {isMyGroupPage && (
          <div
            className="border-t border-border/70 mt-4 pt-3.5 flex items-center justify-between gap-2 text-muted-foreground hover:text-foreground transition-colors group/chat min-w-0"
            onClick={(e) => {
              e.stopPropagation();
              if (openChat) openChat(group.name, group.id);
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare size={14} className="shrink-0 group-hover/chat:text-brand transition-colors" />
              <span className="text-xs truncate" title={latestMessageText}>
                {latestMessageText}
              </span>
              {isUnread && (
                <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" title="Unread message" />
              )}
            </div>
            <ArrowRight size={13} className="group-hover/chat:translate-x-0.5 transition-transform shrink-0 group-hover/chat:text-brand" />
          </div>
        )}

        {/* Actions Row (Browse mode only) */}
        {!isMyGroupPage && (
          <div className="border-t border-border/70 mt-4 pt-3.5 flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground truncate" title={`Admin: ${group.admin || 'Admin'}`}>
              by {group.admin || 'Admin'}
            </span>
            {group.is_public ? (
              <button
                type="button"
                className="shrink-0 bg-brand hover:bg-brand-hover text-primary-foreground text-xs font-medium px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                onClick={handleJoin}
              >
                <span>Join</span>
                <ArrowRight size={12} />
              </button>
            ) : (
              <button
                type="button"
                className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1 border ${
                  hasRequested
                    ? 'bg-muted border-border text-muted-foreground cursor-not-allowed'
                    : 'bg-background border-border text-foreground hover:bg-muted cursor-pointer'
                }`}
                disabled={hasRequested}
                onClick={handleRequest}
              >
                <Lock size={11} />
                <span>{hasRequested ? 'Requested' : 'Request'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
