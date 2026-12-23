import { useQuery } from '@tanstack/react-query';
import { FileText, FileType2, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { NotesService } from '@/services/database';

interface NotesQuickAccessProps {
  onNavigate?: (tab: string) => void;
}

interface QuickNoteItem {
  id: string;
  title?: string;
  subject?: string | null;
  file_url?: string | null;
  file_name?: string | null;
  updated_at?: string;
}

export const NotesQuickAccess = ({ onNavigate }: NotesQuickAccessProps) => {
  const { user } = useAuth();

  const { data: notes = [] } = useQuery<QuickNoteItem[]>({
    queryKey: ['notes', 'user', user?.id],
    queryFn: async () => {
      if (!user) return [];
      return ((await NotesService.getNotes()) || []) as unknown as QuickNoteItem[];
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const recentNotes = [...notes]
    .sort((a, b) => new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime())
    .slice(0, 4);

  return (
    <Card className="border border-border/80 bg-card text-card-foreground shadow-lg shadow-black/20 rounded-2xl h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
          <FileText size={18} className="text-blue-700 dark:text-blue-300" />
          My Notes Hub
        </CardTitle>
        {onNavigate && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('notes')}
            className="text-xs font-medium text-blue-700 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-200 h-8 px-2"
          >
            View all <ArrowRight size={13} className="ml-1" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between">
        {recentNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center rounded-xl border border-dashed border-border bg-muted/20">
            <FileText size={22} className="text-slate-400 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No notes yet</p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Upload PDFs or create study guides in Notes
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentNotes.map((note) => {
              const isPdf = Boolean(
                note.file_url?.toLowerCase().endsWith('.pdf') ||
                note.file_name?.toLowerCase().endsWith('.pdf')
              );

              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onNavigate?.('notes')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-muted/30 border border-border/70 hover:border-brand/40 hover:bg-muted/60 transition-colors text-left"
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                      isPdf
                        ? 'bg-rose-500/15 border-rose-500/25 text-rose-700 dark:text-rose-300'
                        : 'bg-blue-500/15 border-blue-500/25 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    {isPdf ? <FileType2 size={16} /> : <FileText size={16} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                      {note.title || 'Untitled note'}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded uppercase tracking-wide ${
                          isPdf
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {isPdf ? 'PDF' : 'Study Guide'}
                      </span>
                      {note.subject && (
                        <span className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {note.subject}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
