import { useAuth } from '@/contexts/AuthContext';
import { useProfileData } from '@/hooks/useProfileData';
import { isValidImageUrl } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut, User, Settings } from 'lucide-react';

interface UserMenuProps {
  onProfileClick: () => void;
  onSettingsClick?: () => void;
  isProfileDisabled?: boolean;
}

export function UserMenu({ onProfileClick, onSettingsClick, isProfileDisabled }: UserMenuProps) {
  const { user, signOut } = useAuth();
  const { userProfile } = useProfileData();

  const getInitials = (nameOrEmail: string) => {
    const trimmed = nameOrEmail.trim();
    if (!trimmed) return 'U';
    return trimmed
      .split(/\s+/)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const displayName = userProfile?.display_name || user?.user_metadata?.display_name || 'User';
  const avatarUrl = userProfile?.avatar_url && isValidImageUrl(userProfile.avatar_url)
    ? userProfile.avatar_url
    : undefined;

  const handleSettingsClick = () => {
    if (isProfileDisabled) return;
    if (onSettingsClick) {
      onSettingsClick();
    } else {
      onProfileClick();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-9 w-9 rounded-full" aria-label="Open account menu">
          <Avatar className="h-9 w-9">
            <AvatarImage src={avatarUrl} alt={displayName} />
            <AvatarFallback className="bg-brand text-primary-foreground font-semibold">
              {getInitials(userProfile?.display_name || user?.email || 'U')}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56 bg-popover text-popover-foreground border border-border" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold leading-none text-foreground">
              {displayName}
            </p>
            <p className="text-xs leading-none text-slate-600 dark:text-slate-400">
              {user?.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem 
          disabled={isProfileDisabled}
          onClick={() => !isProfileDisabled && onProfileClick()}
          className={`cursor-pointer text-foreground ${
            isProfileDisabled 
              ? 'opacity-40 cursor-not-allowed' 
              : 'hover:bg-muted'
          }`}
        >
          <User className="mr-2 h-4 w-4" />
          <span>Profile</span>
        </DropdownMenuItem>
        <DropdownMenuItem 
          disabled={isProfileDisabled}
          onClick={handleSettingsClick}
          className={`cursor-pointer text-foreground ${
            isProfileDisabled 
              ? 'opacity-40 cursor-not-allowed' 
              : 'hover:bg-muted'
          }`}
        >
          <Settings className="mr-2 h-4 w-4" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem 
          onClick={() => signOut()}
          className="cursor-pointer text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}