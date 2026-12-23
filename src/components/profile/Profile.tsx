import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit, Flame, Clock, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProfileEditPopup } from '@/components/profile/ProfileEditPopup';
import { ChangePasswordPopup } from '@/components/profile/ChangePasswordPopup';
import { NotificationSettingsPopup } from '@/components/profile/NotificationSettingsPopup';
import { PrivacySettingsPopup } from '@/components/profile/PrivacySettingsPopup';
import { AppearanceSettingsPopup } from '@/components/profile/AppearanceSettingsPopup';
import { DeleteAccountPopup } from '@/components/profile/DeleteAccountPopup';
import { ProfileService } from '@/services/database';
import { useToast } from '@/hooks/use-toast';
import { useProfileData } from '@/hooks/useProfileData';
import { GroupsQuickAccess } from '@/components/dashboard/GroupsQuickAccess';

import { ProfileOverview } from './ProfileOverview';
import { ProfileSettings } from './ProfileSettings';
import { SessionHistoryList } from './SessionHistoryList';
import { FriendsSection } from './FriendsSection';
import { PAGE_TITLE_CLASS } from '@/constants/theme';

export const Profile = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, authLoading, loading, userProfile, userStats, setUserProfile } = useProfileData();

  const [editOpen, setEditOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [notificationSettingsOpen, setNotificationSettingsOpen] = useState(false);
  const [privacySettingsOpen, setPrivacySettingsOpen] = useState(false);
  const [appearanceSettingsOpen, setAppearanceSettingsOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const handleSaveProfile = async (updatedProfile: {
    name: string;
    major?: string;
    year: string;
    bio: string;
    profilePicture: string | null;
  }) => {
    try {
      await ProfileService.updateProfile({
        display_name: updatedProfile.name,
        major: updatedProfile.major,
        year: updatedProfile.year,
        bio: updatedProfile.bio,
        avatar_url: updatedProfile.profilePicture,
      });

      if (userProfile) {
        setUserProfile({
          ...userProfile,
          display_name: updatedProfile.name,
          major: updatedProfile.major,
          year: updatedProfile.year,
          bio: updatedProfile.bio,
          avatar_url: updatedProfile.profilePicture || userProfile.avatar_url,
        });
      }

      toast({
        title: 'Profile Updated',
        description: 'Your profile has been updated successfully.',
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Update Failed',
        description: 'Failed to update profile. Please try again.',
        variant: 'destructive',
      });
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-6 h-6 border-2 border-border border-t-brand rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mb-4">Not Logged In</h2>
          <p className="text-slate-600 dark:text-slate-300">Please log in to view your profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto grid gap-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className={PAGE_TITLE_CLASS}>Profile</h1>
          <p className="text-slate-600 dark:text-slate-300 mt-1 text-sm">
            Your academic identity, study history, connections, and privacy settings.
          </p>
        </div>
        <Button
          onClick={() => setEditOpen(true)}
          variant="outline"
          size="sm"
          className="flex items-center gap-1.5 rounded-xl border border-border bg-card/90 hover:bg-brand/10 hover:border-brand/40 text-card-foreground hover:text-brand transition-all duration-200 shadow-sm px-4 h-9 text-xs font-semibold"
        >
          <Edit size={14} />
          Edit Profile
        </Button>
      </div>

      {/* Tier 1: User Identity Header (Full-Width Card) */}
      <ProfileOverview profile={userProfile} />

      {/* Tier 2: Study Overview & History (Full-Width Card) */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border/80 bg-card text-card-foreground p-5 shadow-lg shadow-black/20">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-blue-700 dark:text-blue-300">
              <Clock size={14} />
              Cumulative Study Hours
            </div>
            <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {userStats.studyHours}
              <span className="text-lg font-medium text-slate-600 dark:text-slate-400 ml-1">hrs</span>
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card text-card-foreground p-5 shadow-lg shadow-black/20">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-violet-700 dark:text-violet-300">
              <Flame size={14} />
              Current Study Streak
            </div>
            <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {userStats.studyStreak}
              <span className="text-lg font-medium text-slate-600 dark:text-slate-400 ml-1">
                {userStats.studyStreak === 1 ? 'day' : 'days'}
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card text-card-foreground p-5 shadow-lg shadow-black/20">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Layers size={14} />
              Lifetime Sessions
            </div>
            <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {userStats.totalSessions}
            </p>
          </div>
        </div>

        <SessionHistoryList />
      </div>

      {/* Tier 3: Social & Communities Grid (2-Column Desktop Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <FriendsSection />
        <GroupsQuickAccess
          title="My Study Groups"
          maxItems={6}
          onNavigate={(target) => navigate(target === 'dashboard' ? '/' : `/${target}`)}
        />
      </div>

      {/* Tier 4: Account & Privacy Settings (Full-Width Card) */}
      <ProfileSettings
        onPrivacySettings={() => setPrivacySettingsOpen(true)}
        onChangePassword={() => setChangePasswordOpen(true)}
        onNotificationSettings={() => setNotificationSettingsOpen(true)}
        onAppearanceSettings={() => setAppearanceSettingsOpen(true)}
        onDeleteAccount={() => setDeleteAccountOpen(true)}
      />

      <ProfileEditPopup
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        profile={{
          name: userProfile.display_name,
          email: userProfile.email,
          major: userProfile.major || '',
          year: userProfile.year || '',
          bio: userProfile.bio,
          profilePicture: userProfile.avatar_url || '',
        }}
        onSave={handleSaveProfile}
      />

      <PrivacySettingsPopup isOpen={privacySettingsOpen} onClose={() => setPrivacySettingsOpen(false)} />
      <ChangePasswordPopup isOpen={changePasswordOpen} onClose={() => setChangePasswordOpen(false)} />
      <NotificationSettingsPopup isOpen={notificationSettingsOpen} onClose={() => setNotificationSettingsOpen(false)} />
      <AppearanceSettingsPopup isOpen={appearanceSettingsOpen} onClose={() => setAppearanceSettingsOpen(false)} />
      <DeleteAccountPopup isOpen={deleteAccountOpen} onClose={() => setDeleteAccountOpen(false)} />
    </div>
  );
};
