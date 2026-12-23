import { Loader2, Edit, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditSessionDialog } from '@/components/study/EditSessionDialog';
import { format } from 'date-fns';
import { StudyEvent } from '@/hooks/useStudyEvents';
import { getEventIcon, getCategoryLabel } from './EventItem';

interface UpcomingEventsProps {
  events: StudyEvent[];
  loading: boolean;
  onUpdate: () => void;
}

export const UpcomingEvents = ({ events, loading, onUpdate }: UpcomingEventsProps) => {
  return (
    <div className="rounded-2xl border border-border/80 bg-card text-card-foreground shadow-sm p-4">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">Upcoming Events</h3>
      {loading ? (
        <div className="flex justify-center items-center py-4">
          <Loader2 className="h-4 w-4 animate-spin text-slate-500 dark:text-slate-400" />
        </div>
      ) : (
        <div className="space-y-2.5 max-w-3xl">
          {events.slice(0, 5).map((event) => {
            const category = getCategoryLabel(event.type);
            return (
              <div key={event.id} className="group relative flex items-start space-x-3 p-3 bg-muted/30 rounded-xl border border-border/80 hover:border-border transition-all duration-200">
                <div className={`p-2 rounded-lg ${category.bg} flex-shrink-0 flex items-center justify-center h-8 w-8`}>
                  {getEventIcon(event.type)}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate leading-snug">{event.title}</p>
                    <span className={`text-[10px] font-medium tracking-wider uppercase px-1.5 py-0.5 rounded ${category.bg} flex-shrink-0`}>
                      {category.label.split(' ')[0]}
                    </span>
                  </div>
                  {(event.group || event.subject) && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-500/15 text-blue-800 dark:text-blue-300 max-w-full truncate">
                      {event.group ? (event.subject ? `${event.group.name} · ${event.subject}` : event.group.name) : event.subject}
                    </span>
                  )}
                  <p className="text-xs font-normal text-slate-600 dark:text-slate-400 flex items-center">
                    <Clock size={11} className="mr-1 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span className="truncate">
                      {format(event.date, 'EEE, MMM d')} • {format(new Date(event.scheduled_start), 'h:mm a')} - {format(new Date(event.scheduled_end), 'h:mm a')}
                    </span>
                  </p>
                </div>
                <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 ml-1 flex-shrink-0 self-center">
                  <EditSessionDialog 
                    session={{
                      id: event.id,
                      title: event.title,
                      description: event.description,
                      scheduled_start: event.scheduled_start,
                      scheduled_end: event.scheduled_end,
                      max_participants: event.max_participants,
                      group_id: event.group_id,
                      status: event.status,
                      is_public: event.is_public
                    }}
                    onSessionUpdated={onUpdate}
                    trigger={
                      <Button variant="ghost" size="icon" aria-label={`Edit ${event.title}`} className="h-8 w-8 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-md">
                        <Edit size={13} />
                      </Button>
                    }
                  />
                </div>
              </div>
            );
          })}
          {events.length === 0 && (
            <p className="text-sm text-slate-600 dark:text-slate-400 text-center py-4">No upcoming events</p>
          )}
        </div>
      )}
    </div>
  );
};
