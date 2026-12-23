import { useState, useEffect } from 'react';
import { Shield, Eye, Users, Activity, Lock, X, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ProfileService } from '@/services/database';
import type { Json } from '@/integrations/supabase/types';

interface PrivacySettingsPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PrivacySettingsState {
  profileVisibility: 'everyone' | 'friends' | 'private';
  studyStatsVisible: boolean;
  onlineStatus: boolean;
  allowFriendRequests: boolean;
  showStudyGroups: boolean;
  allowDirectMessages: boolean;
  shareStudyActivity: boolean;
}

const DEFAULT_PRIVACY_SETTINGS: PrivacySettingsState = {
  profileVisibility: 'friends',
  studyStatsVisible: true,
  onlineStatus: true,
  allowFriendRequests: true,
  showStudyGroups: true,
  allowDirectMessages: true,
  shareStudyActivity: false,
};

export const PrivacySettingsPopup = ({ isOpen, onClose }: PrivacySettingsPopupProps) => {
  const [settings, setSettings] = useState<PrivacySettingsState>(DEFAULT_PRIVACY_SETTINGS);
  const [loading, setLoading] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const profile = await ProfileService.getCurrentUser();
        const prof = profile as { privacy_settings?: Partial<PrivacySettingsState> } | null;
        if (prof?.privacy_settings) {
          setSettings({
            ...DEFAULT_PRIVACY_SETTINGS,
            ...prof.privacy_settings,
          });
        }
      } catch (error) {
        console.error('Error loading privacy settings:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      loadSettings();
    }
  }, [isOpen]);

  const handleToggle = (key: Exclude<keyof PrivacySettingsState, 'profileVisibility'>) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleVisibilityChange = (value: string) => {
    if (value === 'everyone' || value === 'friends' || value === 'private') {
      setSettings((prev) => ({
        ...prev,
        profileVisibility: value,
      }));
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      await ProfileService.updateProfile({
        privacy_settings: settings as unknown as Json,
      });
      toast({
        title: 'Privacy Settings Updated',
        description: 'Your privacy preferences have been saved.',
      });
      onClose();
    } catch (error) {
      console.error('Error saving privacy settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save privacy settings. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg w-full bg-popover text-popover-foreground border border-border rounded-2xl p-6 shadow-2xl overflow-hidden [&>button]:hidden max-h-[85vh] flex flex-col">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border shrink-0">
          <div>
            <DialogTitle className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center flex-shrink-0">
                <Shield size={18} />
              </div>
              Privacy Settings
            </DialogTitle>
            <DialogDescription className="sr-only">
              Manage profile visibility, social interactions, and study activity privacy.
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
            title="Close"
            aria-label="Close privacy settings"
          >
            <X size={18} />
          </button>
        </DialogHeader>

        <div className="space-y-5 py-2 overflow-y-auto custom-scrollbar flex-1">
          {/* Profile Visibility */}
          <div className="space-y-2.5">
            <h3 className="flex items-center font-bold text-sm text-foreground">
              <Eye size={16} className="mr-2 text-brand" />
              Profile Visibility
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <Label htmlFor="profileVisibility" className="text-sm font-semibold text-foreground">
                  Who can see your profile
                </Label>
                <Select
                  value={settings.profileVisibility}
                  onValueChange={handleVisibilityChange}
                >
                  <SelectTrigger
                    id="profileVisibility"
                    className="w-36 bg-popover border-border h-9 text-xs font-semibold"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    <SelectItem value="everyone">Everyone</SelectItem>
                    <SelectItem value="friends">Friends Only</SelectItem>
                    <SelectItem value="private">Private</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <div>
                  <Label htmlFor="studyStatsVisible" className="text-sm font-semibold text-foreground">
                    Show study statistics
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Allow others to see your total study hours
                  </p>
                </div>
                <Switch
                  id="studyStatsVisible"
                  checked={settings.studyStatsVisible}
                  onCheckedChange={() => handleToggle('studyStatsVisible')}
                />
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <div>
                  <Label htmlFor="showStudyGroups" className="text-sm font-semibold text-foreground">
                    Show joined study groups
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Display public study groups on your profile
                  </p>
                </div>
                <Switch
                  id="showStudyGroups"
                  checked={settings.showStudyGroups}
                  onCheckedChange={() => handleToggle('showStudyGroups')}
                />
              </div>
            </div>
          </div>

          {/* Social Privacy */}
          <div className="space-y-2.5">
            <h3 className="flex items-center font-bold text-sm text-foreground">
              <Users size={16} className="mr-2 text-brand" />
              Social Privacy
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <div>
                  <Label htmlFor="allowFriendRequests" className="text-sm font-semibold text-foreground">
                    Allow friend requests
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Let other students send you friend requests
                  </p>
                </div>
                <Switch
                  id="allowFriendRequests"
                  checked={settings.allowFriendRequests}
                  onCheckedChange={() => handleToggle('allowFriendRequests')}
                />
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <div>
                  <Label htmlFor="allowDirectMessages" className="text-sm font-semibold text-foreground">
                    Allow direct messages
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Receive private messages from other users
                  </p>
                </div>
                <Switch
                  id="allowDirectMessages"
                  checked={settings.allowDirectMessages}
                  onCheckedChange={() => handleToggle('allowDirectMessages')}
                />
              </div>
            </div>
          </div>

          {/* Activity Status */}
          <div className="space-y-2.5">
            <h3 className="flex items-center font-bold text-sm text-foreground">
              <Activity size={16} className="mr-2 text-brand" />
              Activity Status
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <div>
                  <Label htmlFor="onlineStatus" className="text-sm font-semibold text-foreground">
                    Show online status
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Let others see when you are active
                  </p>
                </div>
                <Switch
                  id="onlineStatus"
                  checked={settings.onlineStatus}
                  onCheckedChange={() => handleToggle('onlineStatus')}
                />
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <div>
                  <Label htmlFor="shareStudyActivity" className="text-sm font-semibold text-foreground">
                    Share study activity
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Let friends see your current study sessions
                  </p>
                </div>
                <Switch
                  id="shareStudyActivity"
                  checked={settings.shareStudyActivity}
                  onCheckedChange={() => handleToggle('shareStudyActivity')}
                />
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground">
            <Lock size={14} className="text-brand shrink-0 mt-0.5" />
            <span>
              Your email address is kept private from public study group views and is only visible to you and accepted connections where supported.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="bg-card hover:bg-muted text-foreground border border-border rounded-xl px-4 h-10 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="bg-brand hover:bg-brand-hover text-primary-foreground rounded-xl px-5 h-10 text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center transition-all duration-200"
          >
            {loading ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
            {loading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
