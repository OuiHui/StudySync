import { useState, useEffect } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { StandardDialogContent, ModalHeader, FormLabel, ModalFooter } from '@/components/ui/modal-primitives';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Star, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ReflectionGoalItem {
  id: string;
  title: string;
  completed: boolean;
}

interface ReflectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rating: number, notes: string) => Promise<void>;
  loading?: boolean;
  goals?: ReflectionGoalItem[];
  onToggleGoal?: (goalId: string, completed: boolean) => Promise<void> | void;
}

export const ReflectionDialog = ({
  isOpen,
  onClose,
  onSubmit,
  loading = false,
  goals = [],
  onToggleGoal,
}: ReflectionDialogProps) => {
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');
  const [checkedGoals, setCheckedGoals] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      const initial: Record<string, boolean> = {};
      goals.forEach((goal) => {
        initial[goal.id] = goal.completed;
      });
      setCheckedGoals(initial);
    }
  }, [isOpen, goals]);

  const handleGoalToggle = async (goal: ReflectionGoalItem, checked: boolean) => {
    setCheckedGoals((prev) => ({ ...prev, [goal.id]: checked }));
    if (onToggleGoal) {
      try {
        await onToggleGoal(goal.id, checked);
      } catch (err) {
        console.error('Failed to update goal check-in:', err);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast({
        title: 'Rating required',
        description: 'Please rate your focus level before submitting.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await onSubmit(rating, notes);
      toast({
        title: 'Reflection Saved',
        description: 'Great job completing your study session!',
      });
      setRating(0);
      setNotes('');
      onClose();
    } catch (error: unknown) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save reflection',
        variant: 'destructive',
      });
    }
  };

  const handleSkip = async () => {
    try {
      await onSubmit(0, 'Skipped reflection');
      toast({
        title: 'Session Finished',
        description: 'Great job completing your study session!',
      });
      setRating(0);
      setNotes('');
      onClose();
    } catch (error: unknown) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to finish session',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <StandardDialogContent size="lg">
        <ModalHeader title="Session Complete!" icon={<Sparkles size={18} />} onClose={onClose} />

        <form onSubmit={handleSubmit} className="space-y-5 pt-1.5">
          <div className="flex flex-col items-center space-y-2 p-4 bg-muted/60 rounded-xl border border-border">
            <FormLabel required>How focused were you?</FormLabel>
            <div className="flex space-x-1.5">
              {[1, 2, 3, 4, 5].map((starValue) => {
                const isStarred = (hoverRating || rating) >= starValue;
                return (
                  <button
                    key={starValue}
                    type="button"
                    onClick={() => setRating(starValue)}
                    onMouseEnter={() => setHoverRating(starValue)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`Rate ${starValue} out of 5`}
                    className="p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-md transition-transform hover:scale-110 duration-150"
                  >
                    <Star
                      size={28}
                      className={`${
                        isStarred ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'
                      } transition-colors duration-150`}
                    />
                  </button>
                );
              })}
            </div>
            {rating > 0 && (
              <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                {rating === 1 && 'Very Distracted'}
                {rating === 2 && 'Somewhat Focused'}
                {rating === 3 && 'Focused'}
                {rating === 4 && 'Highly Productive'}
                {rating === 5 && 'Deep Flow State'}
              </span>
            )}
          </div>

          {goals.length > 0 && (
            <div className="space-y-2 p-3.5 bg-muted/40 rounded-xl border border-border">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-50">
                <CheckCircle2 size={14} className="text-emerald-700 dark:text-emerald-300" />
                Session Goal Check-In
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                {goals.map((goal) => {
                  const isChecked = !!checkedGoals[goal.id];
                  return (
                    <label
                      key={goal.id}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-card/80 border border-border/60 cursor-pointer text-xs text-foreground"
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={(checked) => handleGoalToggle(goal, Boolean(checked))}
                      />
                      <span className={isChecked ? 'line-through text-slate-500 dark:text-slate-400' : ''}>
                        {goal.title}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <FormLabel htmlFor="notes">Reflections / Accomplishments</FormLabel>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you achieve? Any obstacles you overcame?"
              rows={3}
              disabled={loading}
              className="bg-muted/60 border-border text-foreground placeholder:text-muted-foreground rounded-lg focus-visible:ring-brand focus-visible:border-brand text-sm leading-relaxed resize-y font-normal"
            />
          </div>

          <ModalFooter onCancel={handleSkip} cancelText="Skip">
            <button
              type="submit"
              disabled={loading || rating === 0}
              className="bg-brand hover:bg-brand-hover text-primary-foreground rounded-xl px-5 h-10 text-sm font-semibold disabled:opacity-50 flex items-center justify-center transition-all duration-200"
            >
              {loading ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
              {loading ? 'Saving...' : 'Submit Reflection'}
            </button>
          </ModalFooter>
        </form>
      </StandardDialogContent>
    </Dialog>
  );
};
