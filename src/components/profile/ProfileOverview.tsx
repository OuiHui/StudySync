import { Mail, Calendar, GraduationCap, BookOpen } from 'lucide-react';
import { UserProfile } from '@/hooks/useProfileData';
import { isValidImageUrl } from '@/lib/utils';

interface ProfileOverviewProps {
  profile: UserProfile;
}

const AVATAR_COLORS = [
  'from-violet-500 to-purple-600',
  'from-sky-500 to-blue-600',
  'from-emerald-500 to-teal-600',
  'from-orange-500 to-amber-600',
  'from-rose-500 to-pink-600',
];

export const ProfileOverview = ({ profile }: ProfileOverviewProps) => {
  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getAvatarGradient = (name: string) => {
    const index = (name?.charCodeAt(0) || 0) % AVATAR_COLORS.length;
    return AVATAR_COLORS[index];
  };

  const formatJoinDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const gradient = getAvatarGradient(profile.display_name);

  return (
    <div className="rounded-2xl border border-border/80 bg-card text-card-foreground p-6 shadow-lg shadow-black/20">
      <div className="flex flex-col sm:flex-row items-start gap-5">
        {/* Circular Avatar */}
        <div className="flex-shrink-0">
          <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm ring-2 ring-border`}>
            {profile.avatar_url && isValidImageUrl(profile.avatar_url) ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name || 'Profile'}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-white text-2xl font-semibold tracking-tight">
                {getInitials(profile.display_name)}
              </span>
            )}
          </div>
        </div>

        {/* Identity Details */}
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-50 truncate">
            {profile.display_name}
          </h2>

          {/* Major & Academic Year tags directly beneath user's name */}
          {(profile.major || profile.year) && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {profile.major && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-500/25">
                  <BookOpen size={12} className="shrink-0" />
                  {profile.major}
                </span>
              )}
              {profile.year && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/25">
                  <GraduationCap size={12} className="shrink-0" />
                  {profile.year}
                </span>
              )}
            </div>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <Mail size={13} className="shrink-0" />
              {profile.email}
            </span>
            {profile.created_at && (
              <span className="flex items-center gap-1.5">
                <Calendar size={13} className="shrink-0" />
                Joined {formatJoinDate(profile.created_at)}
              </span>
            )}
          </div>

          {profile.bio ? (
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {profile.bio}
            </p>
          ) : (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 italic">
              No bio yet. Click Edit Profile to add a short introduction.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
