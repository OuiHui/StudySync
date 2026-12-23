import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { ReflectionDialog } from './ReflectionDialog';
import { SessionSettings } from './SessionSettings';
import { TimerDisplay } from './TimerDisplay';
import { StudyMaterial } from './StudyMaterial';
import { StudyGoals } from './StudyGoals';
import { AmbientSoundMixer } from './AmbientSoundMixer';
import { SessionDetailsDialog } from './SessionDetailsDialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useTimer } from '@/hooks/useTimer';
import { useProfileData } from '@/hooks/useProfileData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil, Maximize2, Minimize2, Target } from 'lucide-react';

import { DEFAULT_THEME, PAGE_TITLE_CLASS } from '@/constants/theme';

interface StudySessionProps {
  onTimerUpdate?: (isActive: boolean, timeLeft: number, initialTime?: number, mode?: 'work' | 'break') => void;
  globalTimerState?: {
    isActive: boolean;
    timeLeft: number;
    initialTime: number;
    mode: 'work' | 'break';
  };
}

export const StudySession = ({ onTimerUpdate, globalTimerState }: StudySessionProps) => {
  const {
    workDuration,
    breakDuration,
    longBreakDuration,
    timeLeft,
    isActive,
    mode,
    sessions,
    sessionGoal,
    showCompletionEffect,
    progress,
    handleSettingsChange,
    toggleTimer,
    resetTimer,
    setSessionGoal
  } = useTimer({ onTimerUpdate, globalTimerState: globalTimerState as any });

  const { user } = useAuth();
  const { toast } = useToast();
  const { userStats } = useProfileData();
  const { currentTheme } = useOutletContext<any>() || {};
  const queryClient = useQueryClient();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [savingReflection, setSavingReflection] = useState(false);
  const [minimalFocus, setMinimalFocus] = useState(false);
  const [focusIntention, setFocusIntention] = useState(() => {
    try {
      return localStorage.getItem('solo_focus_intention') || '';
    } catch {
      return '';
    }
  });
  const [startTime, setStartTime] = useState<string | null>(null);

  const handleIntentionChange = (val: string) => {
    setFocusIntention(val);
    try {
      localStorage.setItem('solo_focus_intention', val);
    } catch {
      // ignore storage failures
    }
  };

  const formatTimeStr = (dateStr: string | null | undefined) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'N/A';
    }
  };

  const getEstimatedEndTime = () => {
    const start = startTime ? new Date(startTime) : new Date();
    const totalSeconds = sessionGoal * (workDuration + breakDuration);
    const end = new Date(start.getTime() + totalSeconds * 1000);
    return end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Local storage study goals for Solo session
  const [goals, setGoals] = useState<{ id: string; title: string; completed: boolean }[]>([]);

  useEffect(() => {
    setStartTime(new Date().toISOString());
    const saved = localStorage.getItem('solo_study_goals');
    if (saved) {
      try {
        setGoals(JSON.parse(saved));
      } catch (err) {
        console.error(err);
      }
    } else {
      setGoals([
        { id: '1', title: 'Review lecture notes', completed: false },
        { id: '2', title: 'Solve practice problems', completed: false }
      ]);
    }
  }, []);

  const saveGoals = (newGoals: typeof goals) => {
    setGoals(newGoals);
    localStorage.setItem('solo_study_goals', JSON.stringify(newGoals));
  };

  const handleAddGoal = async (title: string) => {
    const newGoal = {
      id: Math.random().toString(36).substring(2),
      title,
      completed: false
    };
    saveGoals([...goals, newGoal]);
  };

  const handleToggleGoal = async (goalId: string, completed: boolean) => {
    saveGoals(goals.map(g => g.id === goalId ? { ...g, completed } : g));
  };

  const handleDeleteGoal = async (goalId: string) => {
    saveGoals(goals.filter(g => g.id !== goalId));
  };

  const handleReflectionSubmit = async (rating: number, notes: string) => {
    setSavingReflection(true);
    try {
      const minutesStudied = Math.round(sessions * (workDuration / 60));
      const endTime = new Date().toISOString();

      const { data: inserted, error } = await supabase
        .from('study_sessions')
        .insert({
          title: 'Solo Study Session',
          subject: 'Solo Study',
          scheduled_start: startTime || endTime,
          scheduled_end: endTime,
          actual_start: startTime,
          actual_end: endTime,
          target_duration: minutesStudied,
          reflection_rating: rating,
          reflection_notes: notes,
          status: 'completed',
          created_by: user?.id,
        })
        .select();

      console.log('[soloSession] insert result:', inserted, 'error:', error);

      if (error) throw error;

      // Refresh session history and dashboard so new entry is visible immediately
      await queryClient.invalidateQueries({ queryKey: ['sessionHistory', user?.id] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });

      toast({
        title: 'Session saved',
        description: `Successfully logged ${minutesStudied} minutes of study!`,
      });
      setReflectionOpen(false);
      resetTimer();
    } catch (err) {
      console.error(err);
      toast({ title: 'Error saving session', variant: 'destructive' });
    } finally {
      setSavingReflection(false);
    }
  };

  const gradientClass = currentTheme?.gradient || DEFAULT_THEME.gradient;

  return (
    <div className="p-6 overflow-y-auto min-h-[calc(100vh-2rem)] flex flex-col justify-center items-center">
      <div className="max-w-3xl w-full space-y-6 flex flex-col items-center">
        {showCompletionEffect && (
          <div className="fixed inset-0 bg-green-500/20 dark:bg-green-400/20 flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg text-center">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
                {mode === 'work' ? 'Work Session Complete!' : 'Break Time Over!'}
              </h2>
              <p className="text-gray-600 dark:text-gray-300">Great job!</p>
            </div>
          </div>
        )}

        {/* Inline Details Panel */}
        <div className="w-full max-w-xl text-center space-y-2 select-none shrink-0 bg-card/70 text-card-foreground p-4 rounded-xl border border-border backdrop-blur-sm shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="w-24 hidden sm:block" />
            <h1 className={PAGE_TITLE_CLASS}>
              Solo Study Session
            </h1>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMinimalFocus((prev) => !prev)}
              className="h-8 text-xs font-semibold rounded-xl border-border shrink-0"
              aria-pressed={minimalFocus}
            >
              {minimalFocus ? <Minimize2 size={13} className="mr-1.5" /> : <Maximize2 size={13} className="mr-1.5" />}
              {minimalFocus ? 'Exit Focus' : 'Minimal'}
            </Button>
          </div>
          
          {!minimalFocus && (
            <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400 font-medium">
              <div className="flex items-center space-x-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Subject:</span>
                <span className="text-foreground">Solo Study</span>
              </div>
              <div className="h-3 w-[1px] bg-border" />
              <div className="flex items-center space-x-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Start:</span>
                <span className="text-foreground">{formatTimeStr(startTime)}</span>
              </div>
              <div className="h-3 w-[1px] bg-border" />
              <div className="flex items-center space-x-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Est. End:</span>
                <span className="text-violet-700 dark:text-violet-300 font-semibold">{getEstimatedEndTime()}</span>
              </div>
            </div>
          )}

          {/* Start-of-Session Focus Intention Check-In */}
          <div className="flex items-center gap-2 pt-1 max-w-md mx-auto">
            <Target size={14} className="text-violet-700 dark:text-violet-300 shrink-0" />
            <Input
              value={focusIntention}
              onChange={(e) => handleIntentionChange(e.target.value)}
              placeholder="What concrete goal are you focusing on?"
              aria-label="Session focus intention"
              className="h-8 text-xs bg-muted/40 border-border rounded-lg"
            />
          </div>
        </div>

        {/* Traditional Pomodoro Workspace Grid */}
        <div className={`w-full grid grid-cols-1 ${minimalFocus ? 'max-w-lg' : 'md:grid-cols-3'} gap-6`}>
          {/* Work Session Card */}
          <Card className={`${minimalFocus ? '' : 'md:col-span-2'} border border-border shadow-md bg-card text-card-foreground backdrop-blur-sm`}>
            <CardHeader className="pb-2 border-b border-border">
              <CardTitle className="text-sm font-semibold flex items-center justify-between text-card-foreground">
                <span>Work Session</span>
                {focusIntention.trim() && (
                  <span className="text-xs font-medium text-blue-700 dark:text-blue-300 truncate max-w-[60%]">
                    {focusIntention}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center p-6">
              <TimerDisplay
                timeLeft={timeLeft}
                isActive={isActive}
                mode={mode}
                progress={progress}
                onToggle={toggleTimer}
                onReset={resetTimer}
                onFinish={() => setReflectionOpen(true)}
                showFinishButton={isActive || timeLeft < workDuration}
              />
            </CardContent>
          </Card>

          {/* Sidebar Cards */}
          {!minimalFocus && (
            <div className="md:col-span-1 flex flex-col gap-4">
            {/* Today's Progress Card */}
            <Card className="border border-border shadow-md bg-card text-card-foreground backdrop-blur-sm flex flex-col h-full">
              <CardHeader className="pb-2 border-b border-border">
                <CardTitle className="text-sm font-semibold text-card-foreground">
                  Today's Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-6 px-4 flex-1">
                <div className="text-4xl font-extrabold text-brand mb-1">
                  {sessions}
                </div>
                <div className="text-xs text-muted-foreground font-medium mb-4">
                  Sessions Completed
                </div>
                <div className="w-full bg-brand/20 border border-brand/10 h-3 rounded-full overflow-hidden p-0.5 mb-3">
                  <div 
                    className="bg-brand h-full rounded-full transition-all duration-300" 
                    style={{ width: `${Math.min((sessions / sessionGoal) * 100, 100)}%` }} 
                  />
                </div>
                <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                  <span>Goal: {sessionGoal} sessions</span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-5 w-5 hover:bg-muted text-muted-foreground hover:text-foreground"
                    onClick={() => setSettingsOpen(true)}
                  >
                    <Pencil size={12} />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Timer Configuration Card */}
            <Card className="border border-border shadow-md bg-card text-card-foreground backdrop-blur-sm flex flex-col">
              <CardHeader className="pb-2 border-b border-border flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold text-card-foreground">
                  Timer Configuration
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7 hover:bg-muted text-muted-foreground hover:text-foreground"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Edit timer configuration"
                >
                  <Pencil size={12} />
                </Button>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-medium">Work Duration</span>
                  <span className="text-foreground font-semibold">{workDuration / 60} min</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-medium">Break Duration</span>
                  <span className="text-foreground font-semibold">{breakDuration / 60} min</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-medium">Long Break</span>
                  <span className="text-foreground font-semibold">{longBreakDuration / 60} min</span>
                </div>
              </CardContent>
            </Card>
          </div>
          )}
        </div>

        {/* Ambient Soundscape Mixer (available in both full & minimal focus views) */}
        <div className={`w-full ${minimalFocus ? 'max-w-lg' : ''}`}>
          <AmbientSoundMixer compact={minimalFocus} />
        </div>

        {/* Lower Cards Area: Goals and Materials 50/50 side-by-side layout */}
        {!minimalFocus && (
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div className="h-full min-h-0">
              <StudyGoals
                goals={goals as any}
                loading={false}
                isHost={true}
                onAddGoal={handleAddGoal}
                onToggleGoal={handleToggleGoal}
                onDeleteGoal={handleDeleteGoal}
              />
            </div>
            <div className="h-full min-h-0">
              <StudyMaterial />
            </div>
          </div>
        )}
      </div>

      <SessionSettings
        workDuration={workDuration}
        breakDuration={breakDuration}
        longBreakDuration={longBreakDuration}
        sessionGoal={sessionGoal}
        onSettingsChange={handleSettingsChange}
        onSessionGoalChange={setSessionGoal}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />

      <ReflectionDialog
        isOpen={reflectionOpen}
        onClose={() => setReflectionOpen(false)}
        onSubmit={handleReflectionSubmit}
        loading={savingReflection}
        goals={goals}
        onToggleGoal={handleToggleGoal}
      />
    </div>
  );
};
