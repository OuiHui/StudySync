import { ArrowLeft, Settings, Users, Calculator, Atom, Code, Globe, Music, Camera, Heart, Star, Zap, PanelRight, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfileModal } from '@/contexts/UserProfileModalContext';
import { isValidImageUrl } from '@/lib/utils';

const getIconComponent = (iconName: string) => {
  const iconMap: { [key: string]: any } = {
    Users, Calculator, Atom, Code, Globe, Music, Camera, Heart, Star, Zap
  };
  return iconMap[iconName] || Users;
};

const renderGroupIcon = (iconValue: string, size: number = 22, className: string = "text-white") => {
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

interface GroupPageHeaderProps {
  group: any;
  enrolled: boolean;
  onBack: () => void;
  chatOpen: boolean;
  onChatToggle: () => void;
  onSettingsOpen: () => void;
  onLeaveGroup: () => void;
  onJoinGroup: () => void;
  members: any[];
}

export const GroupPageHeader = ({
  group,
  enrolled,
  onBack,
  chatOpen,
  onChatToggle,
  onSettingsOpen,
  onLeaveGroup,
  onJoinGroup,
  members
}: GroupPageHeaderProps) => {
  const { user } = useAuth();
  const { openProfile } = useUserProfileModal();

  const isFull = group.max_members && members.length >= group.max_members;
  const adminMember = members.find((m: any) => m.id === group.created_by || m.role === 'admin');
  const isCreator = user?.id === group.created_by;
  const isMemberOrCreator = enrolled || isCreator;
  const isPublic = group.is_public !== false;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft size={15} />
        <span>Back to Groups</span>
      </button>

      <div className="bg-card text-card-foreground border border-border rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          {/* Identity & Metadata */}
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${
                isValidImageUrl(group.icon) ? 'bg-muted border border-border' : (group.color || 'bg-brand')
              }`}
            >
              {renderGroupIcon(group.icon || 'Users', 22, "text-white")}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  {group.name}
                </h1>
                {isCreator && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                    Owner
                  </span>
                )}
              </div>

              <div className="flex items-center gap-x-2.5 gap-y-1 mt-1.5 flex-wrap text-xs text-muted-foreground">
                {group.subject && (
                  <>
                    <span className="font-medium text-foreground/80">{group.subject}</span>
                    <span className="text-border" aria-hidden="true">·</span>
                  </>
                )}

                <span className="inline-flex items-center gap-1">
                  {isPublic ? (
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

                {group.max_members && (
                  <>
                    <span className="text-border" aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 tabular-nums ${
                        isFull ? 'text-destructive font-medium' : ''
                      }`}
                    >
                      <Users size={12} />
                      <span>{members.length} / {group.max_members}</span>
                    </span>
                  </>
                )}

                {adminMember && (
                  <>
                    <span className="text-border" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <span>Admin:</span>
                      <button
                        type="button"
                        onClick={() => openProfile(adminMember.id)}
                        className="font-medium text-foreground/80 hover:text-foreground hover:underline transition-colors focus:outline-none"
                      >
                        {adminMember.name}
                      </button>
                    </span>
                  </>
                )}
              </div>

              {group.description && (
                <p className="text-sm text-muted-foreground mt-3 max-w-2xl leading-relaxed">
                  {group.description}
                </p>
              )}
            </div>
          </div>

          {/* Actions & Member Stack */}
          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0 pt-3 border-t border-border lg:pt-0 lg:border-t-0">
            {/* Compact overlapping member avatars */}
            {members.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex -space-x-1.5">
                  {members.slice(0, 4).map((member) => {
                    const initials = (member.name || '?')
                      .split(' ')
                      .map((n: string) => n[0])
                      .join('')
                      .toUpperCase()
                      .substring(0, 2);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => openProfile(member.id)}
                        className="h-7 w-7 rounded-full ring-2 ring-card overflow-hidden bg-muted text-foreground/80 flex items-center justify-center text-[10px] font-medium hover:z-10 hover:ring-brand/40 transition-colors focus:outline-none"
                        title={member.name}
                      >
                        {member.avatar && isValidImageUrl(member.avatar) ? (
                          <img
                            className="h-full w-full object-cover"
                            src={member.avatar}
                            alt={member.name}
                          />
                        ) : (
                          initials
                        )}
                      </button>
                    );
                  })}
                  {members.length > 4 && (
                    <div className="h-7 w-7 rounded-full ring-2 ring-card bg-muted flex items-center justify-center text-[10px] font-medium text-muted-foreground select-none tabular-nums">
                      +{members.length - 4}
                    </div>
                  )}
                </div>
              </div>
            )}

            {members.length > 0 && (isMemberOrCreator || group.user_role === 'admin' || !isCreator) && (
              <div className="hidden sm:block h-5 w-px bg-border" aria-hidden="true" />
            )}

            <div className="flex items-center gap-2">
              {isMemberOrCreator && (
                <Button
                  onClick={onChatToggle}
                  variant="outline"
                  size="sm"
                  className={`h-8 gap-1.5 rounded-lg border-border transition-colors ${
                    chatOpen
                      ? 'border-brand/40 bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title={chatOpen ? "Close Chat Panel" : "Open Chat Panel"}
                >
                  <PanelRight size={15} />
                  <span className="hidden sm:inline">Chat</span>
                </Button>
              )}

              {group.user_role === 'admin' && (
                <Button
                  onClick={onSettingsOpen}
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-lg border-border text-muted-foreground hover:text-foreground"
                  title="Group Settings"
                >
                  <Settings size={15} />
                </Button>
              )}

              {!isCreator && (
                enrolled ? (
                  <Button
                    onClick={onLeaveGroup}
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/5 transition-colors"
                  >
                    Leave
                  </Button>
                ) : isPublic ? (
                  <Button
                    onClick={onJoinGroup}
                    disabled={!!isFull}
                    size="sm"
                    className={
                      isFull
                        ? 'h-8 rounded-lg bg-muted text-muted-foreground border border-border cursor-not-allowed hover:bg-muted'
                        : 'h-8 rounded-lg bg-brand hover:bg-brand-hover text-primary-foreground font-medium'
                    }
                  >
                    {isFull ? 'Group Full' : 'Join Group'}
                  </Button>
                ) : (
                  <Button
                    disabled
                    size="sm"
                    className="h-8 rounded-lg bg-muted text-muted-foreground border border-border cursor-not-allowed"
                  >
                    Invite Required
                  </Button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

