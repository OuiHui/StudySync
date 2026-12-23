import { Lock, Bell, Palette, Shield, Trash2, ChevronRight } from 'lucide-react';

interface ProfileSettingsProps {
  onChangePassword: () => void;
  onNotificationSettings: () => void;
  onPrivacySettings?: () => void;
  onAppearanceSettings?: () => void;
  onDeleteAccount: () => void;
}

export const ProfileSettings = ({
  onChangePassword,
  onNotificationSettings,
  onPrivacySettings,
  onAppearanceSettings,
  onDeleteAccount,
}: ProfileSettingsProps) => {
  const settingsItems = [
    ...(onPrivacySettings
      ? [
          {
            icon: Shield,
            label: 'Privacy Settings',
            description: 'Control profile, study history, and social visibility',
            onClick: onPrivacySettings,
          },
        ]
      : []),
    {
      icon: Lock,
      label: 'Change Password',
      description: 'Update your login credentials',
      onClick: onChangePassword,
    },
    {
      icon: Bell,
      label: 'Notifications',
      description: 'Manage email and push alerts',
      onClick: onNotificationSettings,
    },
    ...(onAppearanceSettings
      ? [
          {
            icon: Palette,
            label: 'Appearance & Theme',
            description: 'Customize theme mode and accent colors',
            onClick: onAppearanceSettings,
          },
        ]
      : []),
  ];

  return (
    <div className="rounded-2xl border border-border/80 bg-card text-card-foreground shadow-lg shadow-black/20 overflow-hidden">
      <div className="px-5 py-4 border-b border-border/80">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          Account &amp; Privacy Settings
        </h3>
      </div>
      <div className="divide-y divide-border/70">
        {settingsItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="w-full flex items-center gap-4 px-5 py-3.5 text-left hover:bg-muted/50 transition-colors group min-h-[56px]"
            >
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0 group-hover:bg-brand/15 transition-colors">
                <Icon size={16} className="text-slate-700 dark:text-slate-300 group-hover:text-brand" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-50">{item.label}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">{item.description}</div>
              </div>
              <ChevronRight size={16} className="text-slate-500 dark:text-slate-400 shrink-0" />
            </button>
          );
        })}

        {/* Danger zone */}
        <button
          type="button"
          onClick={onDeleteAccount}
          className="w-full flex items-center gap-4 px-5 py-3.5 text-left hover:bg-red-50 dark:hover:bg-red-900/15 transition-colors group min-h-[56px]"
        >
          <div className="w-9 h-9 rounded-lg bg-red-500/15 flex items-center justify-center shrink-0">
            <Trash2 size={16} className="text-red-600 dark:text-red-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-red-700 dark:text-red-400">Delete Account</div>
            <div className="text-xs text-red-600/80 dark:text-red-400/80">
              Permanently remove your account and associated data
            </div>
          </div>
          <ChevronRight size={16} className="text-red-500 dark:text-red-400 shrink-0" />
        </button>
      </div>
    </div>
  );
};
