import { useState } from 'react';
import { Calendar, Check, UserPlus, Globe, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { InviteFriendsDialog } from '../friends/InviteFriendsDialog';

interface GroupSessionsTabProps {
  sessions: any[];
  attendingSessions: string[];
  onAttendSession: (id: string) => void;
  onCancelSession: (id: string) => void;
}

export const GroupSessionsTab = ({ sessions, attendingSessions, onAttendSession, onCancelSession }: GroupSessionsTabProps) => {
  const navigate = useNavigate();
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  const handleInviteClick = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setInviteOpen(true);
  };

  const displaySessions = sessions.map(session => {
    const sessionDate = new Date(session.scheduled_start);
    const now = new Date();
    const isPast = sessionDate < now;

    const isLive = (
      ['active', 'running', 'paused'].includes(session.status) ||
      (session.status === 'scheduled' &&
       sessionDate <= now &&
       new Date(session.scheduled_end) >= now)
    );

    return {
      ...session,
      id: session.id,
      title: session.title,
      monthShort: sessionDate.toLocaleDateString('en-US', { month: 'short' }),
      dayNum: sessionDate.toLocaleDateString('en-US', { day: 'numeric' }),
      date: sessionDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      time: sessionDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
      duration: session.duration_minutes ? `${session.duration_minutes} min` : '60 min',
      attendees: session.participant_count || 0,
      type: isLive ? 'active' as const : 'planned' as const,
      isPast
    };
  });

  const getStartedTimeAgo = (start: string) => {
    const diffMs = new Date().getTime() - new Date(start).getTime();
    const diffMins = Math.max(1, Math.floor(diffMs / 60000));
    if (diffMins < 60) return `Started ${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    return `Started ${diffHours} hr ago`;
  };

  if (displaySessions.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl py-12 px-6 text-center space-y-2.5">
        <div className="mx-auto w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
          <Calendar size={18} />
        </div>
        <h3 className="text-sm font-semibold text-foreground">No study sessions scheduled</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          This group doesn't have any study sessions yet. Check back later or schedule one from Group Sessions.
        </p>
      </div>
    );
  }

  const liveSession = displaySessions.find(s => s.type === 'active' && !s.isPast);
  const plannedSessions = displaySessions.filter(s => s.type === 'planned' && !s.isPast);
  const pastSessions = displaySessions.filter(s => s.isPast && s.type !== 'active').reverse();

  return (
    <div className="space-y-6">
      {/* Live session */}
      {liveSession && (
        <div className="bg-card border border-border border-l-2 border-l-emerald-500 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Live now
                </span>
                <span className="text-border" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {liveSession.is_public ? <Globe size={11} /> : <Lock size={11} />}
                  {liveSession.is_public ? 'Public' : 'Private'}
                </span>
              </div>
              <h3 className="text-base font-semibold text-foreground truncate">
                {liveSession.title}
              </h3>
              <p className="text-xs text-muted-foreground tabular-nums">
                {getStartedTimeAgo(liveSession.scheduled_start)} · {liveSession.attendees} in session
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                onClick={() => navigate(`/group-study-session?id=${liveSession.id}`)}
                size="sm"
                className="h-8 rounded-lg bg-brand hover:bg-brand-hover text-primary-foreground font-medium px-4"
              >
                Join session
              </Button>
              <Button
                onClick={() => handleInviteClick(liveSession.id)}
                variant="outline"
                size="sm"
                className="h-8 rounded-lg border-border text-muted-foreground hover:text-foreground gap-1.5"
              >
                <UserPlus size={14} />
                <span>Invite</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Planned Sessions */}
      {plannedSessions.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-0.5">
            Upcoming
          </h4>
          <div className="bg-card border border-border rounded-xl divide-y divide-border overflow-hidden">
            {plannedSessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3.5 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-muted/70 border border-border/60 flex flex-col items-center justify-center shrink-0 tabular-nums">
                    <span className="text-[9px] font-medium uppercase leading-none text-muted-foreground">
                      {session.monthShort}
                    </span>
                    <span className="text-sm font-semibold leading-tight text-foreground">
                      {session.dayNum}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-medium text-foreground truncate">{session.title}</h4>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 flex-wrap tabular-nums">
                      <span>{session.time}</span>
                      <span className="text-border" aria-hidden="true">·</span>
                      <span>{session.duration}</span>
                      <span className="text-border" aria-hidden="true">·</span>
                      <span>{session.is_public ? 'Public' : 'Private'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                  <Button
                    onClick={() => handleInviteClick(session.id)}
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-lg text-muted-foreground hover:text-foreground gap-1.5 px-2.5"
                  >
                    <UserPlus size={13} />
                    <span>Invite</span>
                  </Button>
                  {attendingSessions.includes(session.id) ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 px-2">
                        <Check size={13} />
                        Going
                      </span>
                      <Button
                        onClick={() => onCancelSession(session.id)}
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-lg text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 px-2.5"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={() => onAttendSession(session.id)}
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg border-border text-foreground hover:border-brand/40 hover:text-brand hover:bg-brand/5 px-3"
                    >
                      Attend
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Sessions */}
      {pastSessions.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-0.5">
            Past
          </h4>
          <div className="bg-card border border-border rounded-xl divide-y divide-border overflow-hidden">
            {pastSessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-muted-foreground"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
                    <Check size={14} className="text-muted-foreground/80" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-medium text-foreground/75 truncate">{session.title}</h4>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 tabular-nums">
                      <span>{session.date}</span>
                      <span className="text-border" aria-hidden="true">·</span>
                      <span>{session.duration}</span>
                      <span className="text-border" aria-hidden="true">·</span>
                      <span>{session.is_public ? 'Public' : 'Private'}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedSessionId && (
        <InviteFriendsDialog
          isOpen={inviteOpen}
          onClose={() => {
            setInviteOpen(false);
            setSelectedSessionId(null);
          }}
          type="session"
          id={selectedSessionId}
        />
      )}
    </div>
  );
};
