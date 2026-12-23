import { useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TimerDisplayProps {
  timeLeft: number;
  isActive: boolean;
  mode: 'work' | 'break';
  progress: number;
  onToggle: () => void;
  onReset: () => void;
  onFinish?: () => void;
  showFinishButton?: boolean;
  onSettingsClick?: () => void;
}

const CIRCLE_RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export const TimerDisplay = ({
  timeLeft,
  isActive,
  mode,
  progress,
  onToggle,
  onReset,
  onFinish,
  showFinishButton = false,
  onSettingsClick,
}: TimerDisplayProps) => {
  const progressCircleRef = useRef<SVGCircleElement>(null);

  // Batch visual progress ring updates onto requestAnimationFrame
  useEffect(() => {
    const clampedProgress = Math.min(100, Math.max(0, progress));
    const targetOffset = CIRCUMFERENCE * (1 - clampedProgress / 100);

    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      progressCircleRef.current?.setAttribute('stroke-dashoffset', String(targetOffset));
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      progressCircleRef.current?.setAttribute('stroke-dashoffset', String(targetOffset));
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [progress]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center select-none w-full">
      {/* Timer Circular Progress Dial */}
      <div className="relative w-72 h-72 mx-auto">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r={CIRCLE_RADIUS}
            stroke="hsl(var(--border))"
            strokeWidth="6"
            fill="transparent"
            className="opacity-50"
          />
          <circle
            ref={progressCircleRef}
            cx="50"
            cy="50"
            r={CIRCLE_RADIUS}
            stroke={mode === 'work' ? 'hsl(var(--brand-primary))' : '#10b981'}
            strokeWidth="6"
            fill="transparent"
            strokeDasharray={`${CIRCUMFERENCE}`}
            strokeDashoffset={`${CIRCUMFERENCE * (1 - Math.min(100, Math.max(0, progress)) / 100)}`}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-700 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-4xl font-extrabold tracking-tight text-foreground tabular-nums" aria-live="polite">
              {formatTime(timeLeft)}
            </div>
            <div className="text-[11px] uppercase font-bold tracking-wider text-slate-600 dark:text-slate-400 mt-1">
              {mode === 'work' ? 'work time' : 'break time'}
            </div>
          </div>
        </div>
      </div>

      {/* Controls Row */}
      <div className="flex flex-wrap justify-center items-center gap-2 mt-6 shrink-0">
        <Button
          onClick={onToggle}
          className={`min-h-[36px] px-4 text-xs font-semibold ${
            mode === 'work'
              ? 'bg-brand hover:bg-brand-hover text-primary-foreground shadow-sm'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
          } rounded-lg flex items-center space-x-1.5`}
        >
          {isActive ? <Pause size={14} /> : <Play size={14} />}
          <span>{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button
          onClick={onReset}
          variant="outline"
          className="h-9 w-9 p-0 border border-border bg-card text-foreground hover:bg-muted rounded-lg flex items-center justify-center shrink-0"
          title="Reset timer"
          aria-label="Reset"
        >
          <RotateCcw size={14} />
        </Button>
        {onSettingsClick && (
          <Button
            onClick={onSettingsClick}
            variant="outline"
            className="h-9 w-9 p-0 border border-border bg-card text-foreground hover:bg-muted rounded-lg flex items-center justify-center shrink-0"
            title="Session settings"
            aria-label="Settings"
          >
            <Settings size={14} />
          </Button>
        )}
        {onFinish && (
          <Button
            onClick={onFinish}
            variant="secondary"
            disabled={!showFinishButton}
            className="min-h-[36px] px-3 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 rounded-lg transition-colors"
          >
            Finish Session
          </Button>
        )}
      </div>
    </div>
  );
};
