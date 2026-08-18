import { useState } from 'react';
import { useConversation, useAddDocumentToConversation, useRemoveDocumentFromConversation } from '../api/conversations';
import { useDocuments } from '@/features/documents/api/documents';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { X, Plus, FileText } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';

export function DocumentScopeChips({ conversationId }: { conversationId: string }) {
  const { data: conversation, isLoading: isLoadingConv, isError: isErrorConv, error: errorConv, refetch: refetchConv } = useConversation(conversationId);
  const { data: allDocs, isLoading: isLoadingDocs, isError: isErrorDocs, error: errorDocs, refetch: refetchDocs } = useDocuments();
  const removeMutation = useRemoveDocumentFromConversation(conversationId);
  const addMutation = useAddDocumentToConversation(conversationId);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (isLoadingConv || isLoadingDocs) {
    return <div className="flex px-4 py-3"><Spinner size="sm" /></div>;
  }

  if (isErrorConv || isErrorDocs) {
    return <div className="px-4 py-3"><ErrorState message={(errorConv || errorDocs)?.message || "Failed to load scopes."} onRetry={() => { refetchConv(); refetchDocs(); }} /></div>;
  }

  const scopeIds = conversation?.documentIds || [];
  const scopedDocuments = allDocs?.filter(doc => scopeIds.includes(doc.id)) || [];
  const readyDocuments = allDocs?.filter(doc => doc.status === 'ready') || [];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground font-medium flex items-center gap-2">
        <FileText size={16} /> Sources:
      </span>
      {scopedDocuments.length === 0 && (
        <span className="text-sm text-muted-foreground italic">None selected</span>
      )}
      {scopedDocuments.map(doc => (
        <Badge key={doc.id} variant="secondary" className="pl-3 pr-1 py-1 gap-1">
          <span className="truncate max-w-[150px]">{doc.name}</span>
          <button
            onClick={() => removeMutation.mutate(doc.id)}
            disabled={removeMutation.isPending}
            className="rounded-full hover:bg-destructive hover:text-destructive-foreground p-0.5"
          >
            <X size={14} />
          </button>
        </Badge>
      ))}

      <Button variant="outline" size="sm" className="h-6 px-2 text-xs rounded-full gap-1" onClick={() => setIsModalOpen(true)}>
        <Plus size={14} /> Add Document
      </Button>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title="Add Documents to Conversation"
      >
        <div className="space-y-4 max-h-[300px] overflow-y-auto">
          {readyDocuments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents available.</p>
          ) : (
            readyDocuments.map(doc => {
              const isAdded = scopeIds.includes(doc.id);
              return (
              <div key={doc.id} className="flex items-center justify-between p-2 border rounded-md">
                <span className="text-sm truncate mr-4" title={doc.name}>{doc.name}</span>
                <Button 
                  size="sm" 
                  onClick={() => addMutation.mutate(doc.id)}
                  disabled={isAdded || addMutation.isPending}
                  variant={isAdded ? "secondary" : "default"}
                >
                  {isAdded ? "Added" : "Add"}
                </Button>
              </div>
            )})
          )}
        </div>
      </Modal>
    </div>
  );
}
