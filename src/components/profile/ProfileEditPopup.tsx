import { useState, useEffect, useRef } from 'react';
import { User, Pencil, Save, X, Lock, Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ProfileEditPopupProps {
  isOpen: boolean;
  onClose: () => void;
  profile: {
    name: string;
    email: string;
    year: string;
    major?: string;
    bio: string;
    profilePicture?: string;
  };
  onSave: (profile: {
    name: string;
    email: string;
    year: string;
    major?: string;
    bio: string;
    profilePicture: string | null;
  }) => void;
}

const ACADEMIC_YEARS = ['Freshman', 'Sophomore', 'Junior', 'Senior', 'Graduate', 'Other'];

const compressImage = (file: File, maxWidth = 300, maxHeight = 300): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          resolve(event.target?.result as string);
        }
      };
      img.onerror = () => resolve(event.target?.result as string);
      img.src = event.target?.result as string;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
};

export const ProfileEditPopup = ({ isOpen, onClose, profile, onSave }: ProfileEditPopupProps) => {
  const [formData, setFormData] = useState(profile);
  const [profileImage, setProfileImage] = useState<string | null>(profile.profilePicture || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(profile);
      setProfileImage(profile.profilePicture || null);
    }
  }, [profile, isOpen]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImage(file);
        setProfileImage(compressed);
      } catch (error) {
        console.error('Error processing image:', error);
      }
    }
  };

  const handleSave = () => {
    onSave({ ...formData, profilePicture: profileImage });
    onClose();
  };

  const yearOptions = formData.year && !ACADEMIC_YEARS.includes(formData.year)
    ? [formData.year, ...ACADEMIC_YEARS]
    : ACADEMIC_YEARS;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg w-full bg-popover text-popover-foreground border border-border rounded-2xl p-6 shadow-2xl overflow-hidden [&>button]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border">
          <div>
            <DialogTitle className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center flex-shrink-0">
                <User size={18} />
              </div>
              Edit Profile
            </DialogTitle>
            <DialogDescription className="sr-only">
              Update your profile picture, display name, major, academic year, and bio.
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile dialog"
            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
            title="Close"
          >
            <X size={18} />
          </button>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Top Section: Visual Identity */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-24 h-24">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Profile preview"
                  className="w-full h-full rounded-full object-cover border-2 border-brand shadow-sm"
                />
              ) : (
                <div className="w-full h-full bg-brand/20 text-brand rounded-full flex items-center justify-center border-2 border-brand">
                  <User size={36} />
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Edit profile picture"
                className="absolute bottom-0 right-0 bg-brand text-primary-foreground p-2 rounded-full cursor-pointer hover:bg-brand-hover shadow-md transition-colors"
              >
                <Pencil size={13} />
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl text-xs font-semibold h-8 px-3 border-border"
            >
              <Upload size={13} className="mr-1.5" />
              Change Icon / Upload Picture
            </Button>
          </div>

          {/* Middle Section: Grouped Input Fields */}
          <div className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="name" className="text-sm font-semibold text-foreground">
                Name <span className="text-red-500 ml-0.5">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-muted/40 border-border text-foreground placeholder:text-muted-foreground rounded-xl h-10 focus-visible:ring-brand focus-visible:border-brand text-sm font-medium"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="email" className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                Email
                <Lock size={12} className="text-slate-500 dark:text-slate-400" aria-hidden="true" />
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                readOnly
                disabled
                className="bg-muted/60 border-border text-slate-600 dark:text-slate-400 rounded-xl h-10 text-sm font-normal cursor-not-allowed"
              />
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Email is managed by your authentication provider and cannot be edited here.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="major" className="text-sm font-semibold text-foreground">
                  Major
                </Label>
                <Input
                  id="major"
                  value={formData.major || ''}
                  onChange={(e) => setFormData({ ...formData, major: e.target.value })}
                  placeholder="e.g. Computer Science"
                  className="bg-muted/40 border-border text-foreground placeholder:text-muted-foreground rounded-xl h-10 focus-visible:ring-brand focus-visible:border-brand text-sm font-medium"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="year" className="text-sm font-semibold text-foreground">
                  Academic Year
                </Label>
                <Select
                  value={formData.year || ''}
                  onValueChange={(value) => setFormData({ ...formData, year: value })}
                >
                  <SelectTrigger
                    id="year"
                    className="bg-muted/40 border-border text-foreground rounded-xl h-10 focus:ring-brand text-sm font-medium"
                  >
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    {yearOptions.map((yr) => (
                      <SelectItem key={yr} value={yr}>
                        {yr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="bio" className="text-sm font-semibold text-foreground">
                Bio
              </Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder="Tell fellow students what you're studying..."
                className="bg-muted/40 border-border text-foreground placeholder:text-muted-foreground rounded-xl focus-visible:ring-brand focus-visible:border-brand text-sm leading-relaxed resize-y font-normal"
                rows={3}
              />
            </div>
          </div>

          {/* Bottom Section: Form Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="bg-card hover:bg-muted text-foreground border border-border rounded-xl px-4 h-10 text-sm font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="bg-brand hover:bg-brand-hover text-primary-foreground rounded-xl px-5 h-10 text-sm font-semibold inline-flex items-center gap-1.5 transition-all duration-200"
            >
              <Save size={16} /> Save Changes
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
