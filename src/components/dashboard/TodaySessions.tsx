import { Calendar, Play, Timer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format, parseISO } from 'date-fns';
import { DashboardSession } from '@/hooks/useDashboardData';
import { useGlobalTimer } from '@/contexts/GlobalTimerContext';

interface TodaySessionsProps {
  sessions: DashboardSession[];
  onJoin: (session: DashboardSession) => void;
  onStartSolo?: () => void;
}

export const TodaySessions = ({ sessions, onJoin, onStartSolo }: TodaySessionsProps) => {
  const { globalTimer } = useGlobalTimer();
  const hasRunningTimer = globalTimer.isActive && globalTimer.timeLeft > 0;

  return (
    <Card className="border border-border/80 bg-card text-card-foreground shadow-lg shadow-black/20 rounded-2xl">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="flex items-center text-slate-900 dark:text-slate-50">
          <Calendar size={20} className="mr-2 text-violet-700 dark:text-violet-300" />
          Live &amp; Active Sessions ({sessions.length})
        </CardTitle>
        <div className="flex items-center gap-2">
          {hasRunningTimer && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25 tabular-nums">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <Timer size={13} />
              {globalTimer.mode === 'work' ? 'Focus' : 'Break'} · {globalTimer.formatTime(globalTimer.timeLeft)}
            </span>
          )}
          {onStartSolo && (
            <Button
              size="sm"
              onClick={onStartSolo}
              className="bg-brand hover:bg-brand-hover text-primary-foreground shadow-sm font-semibold min-h-[36px]"
            >
              <Play size={14} className="mr-1.5" />
              {hasRunningTimer ? 'Open Timer' : 'Start Focus'}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {sessions.length > 0 ? (
          <div className="space-y-3">
            {sessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between gap-3 p-3 bg-brand/10 border border-brand/20 rounded-xl">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 bg-brand rounded-lg flex items-center justify-center shadow-sm text-primary-foreground shrink-0">
                    <Play size={16} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-slate-900 dark:text-slate-50 truncate">{session.title}</h4>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="text-xs font-medium text-blue-800 dark:text-blue-300 truncate">
                        {session.groupName}
                      </span>
                      {session.scheduled_start && (
                        <span className="text-xs font-normal text-slate-600 dark:text-slate-400">
                          {format(parseISO(session.scheduled_start), 'h:mm a')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <Button 
                  size="sm" 
                  className="bg-brand hover:bg-brand-hover text-primary-foreground shadow-sm font-semibold shrink-0 min-h-[36px]"
                  onClick={() => onJoin(session)}
                >
                  Join
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 rounded-xl border border-dashed border-border bg-muted/20">
            <p className="text-slate-700 dark:text-slate-300 font-medium">No sessions scheduled for today</p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Start a solo focus timer or join a group session to get going
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
