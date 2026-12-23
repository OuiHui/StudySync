import { Button } from '@/components/ui/button';
import { EditSessionDialog } from '@/components/study/EditSessionDialog';
import { BookOpen, FileText, Users, Edit, Clock, ExternalLink } from 'lucide-react';
import { StudyEvent } from '@/hooks/useStudyEvents';
import { useNavigate } from 'react-router-dom';

export const getEventIcon = (type: string) => {
  switch (type) {
    case 'study-session': return <BookOpen size={13} className="text-blue-500" />;
    case 'test': return <FileText size={13} className="text-rose-500" />;
    case 'group-session': return <Users size={13} className="text-emerald-500" />;
    default: return <BookOpen size={13} className="text-gray-500" />;
  }
};

export const getCategoryLabel = (type: string) => {
  switch (type) {
    case 'study-session': 
      return { 
        label: 'Study Session', 
        color: 'text-blue-700 dark:text-blue-300', 
        dot: 'bg-blue-500 dark:bg-blue-300',
        bg: 'bg-blue-500/15 text-blue-700 dark:text-blue-300' 
      };
    case 'test': 
      return { 
        label: 'Test Prep', 
        color: 'text-rose-700 dark:text-rose-300', 
        dot: 'bg-rose-500 dark:bg-rose-300',
        bg: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' 
      };
    case 'group-session': 
      return { 
        label: 'Group Session', 
        color: 'text-emerald-700 dark:text-emerald-300', 
        dot: 'bg-emerald-500 dark:bg-emerald-300',
        bg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' 
      };
    default: 
      return { 
        label: 'Event', 
        color: 'text-slate-700 dark:text-slate-300', 
        dot: 'bg-slate-500 dark:bg-slate-300',
        bg: 'bg-slate-500/15 text-slate-700 dark:text-slate-300' 
      };
  }
};

export const getStatusStyle = (status: string, scheduledEnd?: string) => {
  const isPast = scheduledEnd && new Date(scheduledEnd) < new Date();
  const lowerStatus = status.toLowerCase();
  
  if (lowerStatus === 'completed' || lowerStatus === 'finished' || (lowerStatus === 'scheduled' && isPast)) {
    return { text: 'Ended', bg: 'bg-blue-500/15 text-blue-800 dark:text-blue-300' };
  }
  
  switch (lowerStatus) {
    case 'active':
    case 'running':
      return { text: 'Active', bg: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300' };
    case 'paused':
      return { text: 'Paused', bg: 'bg-amber-500/15 text-amber-800 dark:text-amber-300' };
    case 'cancelled':
      return { text: 'Cancelled', bg: 'bg-rose-500/15 text-rose-800 dark:text-rose-300' };
    default: // scheduled
      return { text: 'Scheduled', bg: 'bg-violet-500/15 text-violet-800 dark:text-violet-300' };
  }
};

interface EventItemProps {
  event: StudyEvent;
  compact: boolean;
  onUpdate: () => void;
}

export const EventItem = ({ event, compact, onUpdate }: EventItemProps) => {
  const navigate = useNavigate();
  const category = getCategoryLabel(event.type);
  const statusInfo = event.status ? getStatusStyle(event.status, event.scheduled_end) : null;

  return (
    <div className={`group relative ${compact ? 'p-3' : 'p-4'} bg-white dark:bg-slate-900/40 rounded-xl border border-gray-100 dark:border-slate-800/80 hover:border-gray-200 dark:hover:border-slate-700 shadow-sm transition-all duration-200`}>
      {/* Top row: Category tag & Status / Action */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <span className={`w-1.5 h-1.5 rounded-full ${category.dot}`} />
          <span className={`text-[10px] font-bold tracking-wider uppercase ${category.color}`}>
            {category.label}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          {statusInfo && (
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusInfo.bg}`}>
              {statusInfo.text}
            </span>
          )}
          
          {!compact && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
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
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-md">
                    <Edit size={12} />
                  </Button>
                }
              />
            </div>
          )}
        </div>
      </div>

      {/* Main Info */}
      <div className="space-y-1.5">
        <h4 className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-slate-900 dark:text-slate-50 leading-snug`}>
          {event.title}
        </h4>
        
        {/* Meta Row: Group & Subject Badge + Time */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(event.group || event.subject) && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md font-medium bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-500/20">
              {event.group ? (event.subject ? `${event.group.name} · ${event.subject}` : event.group.name) : event.subject}
            </span>
          )}
          <span className="flex items-center font-normal text-slate-600 dark:text-slate-400">
            <Clock size={12} className="mr-1 text-slate-500 dark:text-slate-400 shrink-0" />
            <span>{event.time}</span>
          </span>
        </div>

        {/* Description */}
        {event.description && (
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2 leading-relaxed">
            {event.description}
          </p>
        )}

        {/* Action Button */}
        {event.group_id &&
          !['completed', 'finished', 'cancelled'].includes(event.status?.toLowerCase() || '') &&
          !(event.status?.toLowerCase() === 'scheduled' && event.scheduled_end && new Date(event.scheduled_end) < new Date()) && (
          <div className="mt-3">
            <Button
              onClick={() => navigate(`/group-study-session?id=${event.id}`)}
              className={`w-full text-white flex items-center justify-center text-xs py-1 h-8 ${
                ['active', 'running', 'paused'].includes(event.status?.toLowerCase() || '')
                  ? 'bg-emerald-500 hover:bg-emerald-600'
                  : 'bg-blue-500 hover:bg-blue-600'
              }`}
              size="sm"
            >
              <ExternalLink size={12} className="mr-1" />
              {['active', 'running', 'paused'].includes(event.status?.toLowerCase() || '') ? 'Join Live Session' : 'Enter Session'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

