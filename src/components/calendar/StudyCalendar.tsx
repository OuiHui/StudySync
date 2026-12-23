import { useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Loader2, CalendarDays } from 'lucide-react';
import { format, isToday, isSameDay } from 'date-fns';
import { useStudyEvents, StudyEvent } from '@/hooks/useStudyEvents';
import { EventItem } from './EventItem';
import { UpcomingEvents } from './UpcomingEvents';

interface StudyCalendarProps {
  showAddButton?: boolean;
  compact?: boolean;
  syncUrl?: boolean;
  selectedDate?: Date;
  onDateChange?: (date: Date) => void;
  onDateClick?: (date: Date, events: StudyEvent[]) => void;
}

const parseLocalDateParam = (value: string | null): Date | undefined => {
  if (!value) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(year, month, day);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month ||
    parsed.getDate() !== day
  ) {
    return undefined;
  }
  return parsed;
};

export const StudyCalendar = ({
  showAddButton = true,
  compact = false,
  syncUrl = true,
  selectedDate: controlledDate,
  onDateChange,
  onDateClick,
}: StudyCalendarProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [internalDate, setInternalDate] = useState<Date>(() => {
    if (controlledDate) return controlledDate;
    if (syncUrl) {
      const fromUrl = parseLocalDateParam(searchParams.get('date'));
      if (fromUrl) return fromUrl;
    }
    return new Date();
  });

  // Single source of truth for selectedDate across calendar picker and event feed
  const selectedDate = useMemo(() => {
    if (controlledDate) return controlledDate;
    if (syncUrl) {
      const fromUrl = parseLocalDateParam(searchParams.get('date'));
      if (fromUrl) return fromUrl;
    }
    return internalDate;
  }, [controlledDate, syncUrl, searchParams, internalDate]);

  const [displayMonth, setDisplayMonth] = useState<Date>(selectedDate);
  const { loading, error, loadEvents, getEventsForDate, getUpcomingEvents, hasEvents } = useStudyEvents();

  const selectedDateEvents = useMemo(
    () => getEventsForDate(selectedDate),
    [selectedDate, getEventsForDate]
  );

  const upcomingEvents = useMemo(
    () => getUpcomingEvents(),
    [getUpcomingEvents]
  );

  const handleDateSelect = useCallback(
    (date: Date | undefined) => {
      if (!date) return;
      const localDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      setInternalDate(localDate);
      setDisplayMonth(localDate);

      if (onDateChange) {
        onDateChange(localDate);
      }

      if (syncUrl && !controlledDate) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.set('date', format(localDate, 'yyyy-MM-dd'));
        setSearchParams(nextParams, { replace: true });
      }

      if (onDateClick) {
        onDateClick(localDate, getEventsForDate(localDate));
      }
    },
    [onDateChange, syncUrl, controlledDate, searchParams, setSearchParams, onDateClick, getEventsForDate]
  );

  return (
    <div className={`${compact ? 'space-y-4' : 'space-y-6'}`}>
      <Card className="border border-border/80 bg-card text-card-foreground shadow-lg shadow-black/20 rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className={`${compact ? 'text-base' : 'text-lg'} text-foreground font-semibold flex items-center gap-2`}>
            <CalendarDays size={18} className="text-violet-600 dark:text-violet-300 shrink-0" />
            Study Calendar
          </CardTitle>
          {showAddButton && !compact && (
            <Button size="sm" className="bg-brand hover:bg-brand-hover text-primary-foreground shadow-sm font-semibold min-h-[36px]">
              <Plus size={16} className="mr-2" />
              Add Event
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-slate-500 dark:text-slate-400" />
              <span className="ml-2 text-sm text-slate-600 dark:text-slate-300">Loading calendar...</span>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600 dark:text-red-400">{error}</p>
              <Button onClick={() => loadEvents()} variant="outline" size="sm" className="mt-2">
                Try Again
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[auto_1px_1fr] gap-6 items-start">
              {/* Calendar picker */}
              <div className="flex justify-center lg:justify-start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  month={displayMonth}
                  onMonthChange={setDisplayMonth}
                  onSelect={handleDateSelect}
                  className={`rounded-xl border border-border bg-muted/20 ${compact ? 'text-sm' : ''}`}
                  classNames={{
                    day_selected:
                      'bg-brand text-primary-foreground font-bold shadow-sm hover:bg-brand-hover hover:text-primary-foreground focus:bg-brand focus:text-primary-foreground',
                    day_today:
                      'font-bold text-violet-700 dark:text-violet-300 underline decoration-2 decoration-violet-500 dark:decoration-violet-300 underline-offset-4',
                    day: 'h-9 w-9 p-0 font-normal rounded-md hover:bg-muted aria-selected:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
                    head_cell: 'text-slate-600 dark:text-slate-400 rounded-md w-9 font-medium text-[0.8rem]',
                  }}
                  modifiers={{
                    hasEvent: (date) => hasEvents(date) && !isSameDay(date, selectedDate),
                    today: (date) => isToday(date) && !isSameDay(date, selectedDate),
                  }}
                  modifiersClassNames={{
                    hasEvent: 'bg-blue-500/15 text-blue-800 dark:text-blue-300 font-semibold',
                    today: 'font-bold text-violet-700 dark:text-violet-300 underline decoration-2 decoration-violet-500 dark:decoration-violet-300 underline-offset-4',
                  }}
                  formatters={{
                    formatDay: (date) => {
                      const dayNumber = date.getDate().toString();
                      return hasEvents(date) ? `${dayNumber}·` : dayNumber;
                    },
                  }}
                />
              </div>

              {/* Divider */}
              <div className="hidden lg:block w-px bg-border self-stretch" />

              {/* Synchronized Event Feed for selected date */}
              <div className="min-w-0 flex flex-col">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      Selected Day Events
                    </p>
                    <h3 className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-slate-900 dark:text-slate-50`}>
                      {format(selectedDate, 'EEEE, MMMM d')}
                      {isToday(selectedDate) && (
                        <span className="ml-2 text-xs font-medium text-violet-700 dark:text-violet-300">
                          (Today)
                        </span>
                      )}
                    </h3>
                  </div>
                  <span className="text-xs font-normal text-slate-600 dark:text-slate-400 tabular-nums">
                    {selectedDateEvents.length} {selectedDateEvents.length === 1 ? 'event' : 'events'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 max-h-72 pr-1">
                  {selectedDateEvents.length > 0 ? (
                    selectedDateEvents.map((event) => (
                      <EventItem key={event.id} event={event} compact={compact} onUpdate={loadEvents} />
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-center rounded-xl border border-dashed border-border bg-muted/20 px-4">
                      <CalendarDays size={24} className="text-slate-400 mb-2" />
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        No events on {format(selectedDate, 'MMM d')}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        Select another date or create a session
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {compact && (
        <UpcomingEvents events={upcomingEvents} loading={loading} onUpdate={loadEvents} />
      )}
    </div>
  );
};
