import { FileText, File, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CollaborativeNote } from '@/hooks/useCollaborativeNotes';

interface NoteListProps {
  notes: CollaborativeNote[];
  userId?: string;
  groupId?: string;
  onCreateClick: () => void;
  onEditClick: (note: CollaborativeNote) => void;
  onDeleteClick: (noteId: string) => void;
}

export const NoteList = ({ notes, userId, groupId, onEditClick, onDeleteClick }: NoteListProps) => {
  const isPDF = (note: CollaborativeNote) => {
    const urlLower = (note.file_url || '').toLowerCase();
    const titleLower = (note.title || '').toLowerCase();
    return urlLower.endsWith('.pdf') || titleLower.endsWith('.pdf');
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (notes.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl py-12 px-6 text-center space-y-2.5">
        <div className="mx-auto w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
          <FileText size={18} />
        </div>
        <h3 className="text-sm font-semibold text-foreground">No notes yet</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          {groupId ? 'Start collaborating by creating your first group note.' : 'Create your first note to get started.'}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl divide-y divide-border overflow-hidden">
      {notes.map((note) => {
        const hasPDF = isPDF(note);
        return (
          <div
            key={note.id}
            className="flex items-center justify-between gap-3 px-4 py-3 group hover:bg-muted/35 transition-colors cursor-pointer"
            onClick={() => onEditClick(note)}
          >
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              {hasPDF ? (
                <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4 text-red-600 dark:text-red-400" />
                </div>
              ) : (
                <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <File className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0">
                <h4 className="text-sm font-medium text-foreground truncate group-hover:text-brand transition-colors">
                  {note.title}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                  {note.profiles?.display_name || 'Unknown'} · {formatDate(note.updated_at)}
                </p>
              </div>
            </div>

            {note.created_by === userId && (
              <div
                className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEditClick(note)}
                  className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                  title="Edit note"
                >
                  <Edit size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDeleteClick(note.id)}
                  className="h-7 w-7 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  title="Delete note"
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
