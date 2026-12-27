import { useState, useEffect } from 'react';
import { Plus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useCollaborativeNotes, CollaborativeNote } from '@/hooks/useCollaborativeNotes';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { NoteList } from './NoteList';
import { CreateNoteDialog } from './CreateNoteDialog';
import { EditNoteDialog } from './EditNoteDialog';
import { UploadMaterialPopup } from './UploadMaterialPopup';

interface CollaborativeNotesProps {
  groupId?: string;
  groupName?: string;
}

export const CollaborativeNotes = ({ groupId, groupName }: CollaborativeNotesProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    notes,
    loading,
    error,
    onlineCollaborators,
    createNote,
    updateNote,
    deleteNote,
    loadNotes,
    broadcastCursor,
    subscribeToCursors,
  } = useCollaborativeNotes(groupId);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<CollaborativeNote | null>(null);
  const [cursorPositions, setCursorPositions] = useState<Record<string, any>>({});
  
  const [newNote, setNewNote] = useState({
    title: '',
    content: '',
    subject: '',
    permission_level: (groupId ? 'group' : 'private') as 'private' | 'friends' | 'group' | 'public',
  });

  const [editForm, setEditForm] = useState({
    title: '',
    content: '',
    subject: '',
  });

  useEffect(() => {
    if (groupId) {
      subscribeToCursors((data) => {
        if (data.user_id !== user?.id) {
          setCursorPositions(prev => ({ ...prev, [data.user_id]: data }));
          setTimeout(() => {
            setCursorPositions(prev => {
              const updated = { ...prev };
              if (Date.now() - data.timestamp > 5000) {
                delete updated[data.user_id];
              }
              return updated;
            });
          }, 5000);
        }
      });
    }
  }, [groupId, subscribeToCursors, user?.id]);

  const handleCreateNote = async () => {
    if (!newNote.title.trim()) {
      toast({ title: "Error", description: "Please enter a note title", variant: "destructive" });
      return;
    }
    try {
      await createNote(newNote);
      setNewNote({ title: '', content: '', subject: '', permission_level: groupId ? 'group' : 'private' });
      setIsCreateDialogOpen(false);
      toast({ title: "Success", description: "Note created successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to create note. Please try again.", variant: "destructive" });
    }
  };

  const handleEditNote = (note: CollaborativeNote) => {
    setEditingNote(note);
    setEditForm({ title: note.title, content: note.content || '', subject: note.subject || '' });
  };

  const handleSaveEdit = async () => {
    if (!editingNote) return;
    try {
      await updateNote(editingNote.id, editForm);
      setEditingNote(null);
      toast({ title: "Success", description: "Note updated successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to update note. Please try again.", variant: "destructive" });
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await deleteNote(noteId);
      toast({ title: "Success", description: "Note deleted successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete note. Please try again.", variant: "destructive" });
    }
  };

  const handleCursorChange = (noteId: string, position: number) => {
    if (groupId) {
      broadcastCursor(noteId, position);
    }
  };

  const onlineCount = Object.keys(onlineCollaborators).length;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-48">
        <div className="text-center">
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-border border-t-brand mx-auto mb-2"></div>
          <p className="text-sm text-muted-foreground">Loading notes...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="border-destructive/30 bg-destructive/5">
        <AlertDescription className="text-destructive text-sm">{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {groupId ? (
            <p className="text-sm text-muted-foreground tabular-nums">
              {notes.length} {notes.length === 1 ? 'note' : 'notes'}
            </p>
          ) : (
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              My Notes
            </h2>
          )}
          {groupId && onlineCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="tabular-nums">{onlineCount} online</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsUploadOpen(true)}
            className="h-8 rounded-lg border-border text-muted-foreground hover:text-foreground gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setIsCreateDialogOpen(true)}
            className="h-8 rounded-lg bg-brand hover:bg-brand-hover text-primary-foreground font-medium gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Note</span>
          </Button>
        </div>
      </div>

      <NoteList 
        notes={notes} 
        userId={user?.id} 
        groupId={groupId} 
        onCreateClick={() => setIsCreateDialogOpen(true)} 
        onEditClick={handleEditNote} 
        onDeleteClick={handleDeleteNote} 
      />

      <CreateNoteDialog 
        isOpen={isCreateDialogOpen} 
        onOpenChange={setIsCreateDialogOpen} 
        groupId={groupId} 
        newNote={newNote} 
        setNewNote={setNewNote} 
        onCreate={handleCreateNote} 
      />

      <UploadMaterialPopup
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={() => loadNotes()}
        groupId={groupId}
      />

      <EditNoteDialog 
        editingNote={editingNote} 
        userId={user?.id}
        onOpenChange={() => setEditingNote(null)} 
        editForm={editForm} 
        setEditForm={setEditForm} 
        onSave={handleSaveEdit} 
        onCursorChange={handleCursorChange} 
      />
    </div>
  );
};