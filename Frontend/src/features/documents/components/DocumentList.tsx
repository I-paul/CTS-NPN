import { useDocuments, useDeleteDocument, useDocumentStatus } from '../api/documents';
import { type Document, type DocumentStatus } from '../types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FileText, Trash2, AlertCircle } from 'lucide-react';

export function DocumentList() {
  const { data: documents, isLoading, isError, error, refetch } = useDocuments();

  if (isLoading) return <div className="flex justify-center p-8"><Spinner /></div>;
  if (isError) return <ErrorState message={error?.message || "Failed to load documents."} onRetry={() => refetch()} />;
  if (!documents?.length) return <EmptyState icon={<FileText size={32} />} title="No documents" description="Upload a document to get started." />;

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {documents.map((doc) => (
        <DocumentCard key={doc.id} document={doc} />
      ))}
    </div>
  );
}

function DocumentCard({ document }: { document: Document }) {
  const { data: statusData } = useDocumentStatus(document.id, document.status);
  const deleteMutation = useDeleteDocument();
  
  const currentStatus = statusData?.status || document.status;
  const isProcessing = currentStatus === 'uploading' || currentStatus === 'processing';
  const isFailed = currentStatus === 'failed';

  return (
    <div className="flex flex-col justify-between p-6 shadow-sm border border-border bg-white rounded-xl hover:shadow-md transition-shadow duration-200">
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4 overflow-hidden">
          <div className="p-3 bg-ink text-paper rounded-xl shrink-0">
            <FileText size={22} strokeWidth={2} />
          </div>
          <div className="truncate">
            <h4 className="text-base font-heading font-semibold text-ink truncate" title={document.name}>{document.name}</h4>
            <p className="text-xs text-muted font-mono mt-1">
              {(document.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          className="shrink-0 text-muted hover:text-danger hover:bg-danger/10 focus:outline-none focus:ring-2 focus:ring-danger focus:ring-offset-1 focus:ring-offset-white"
          onClick={() => deleteMutation.mutate(document.id)}
          disabled={deleteMutation.isPending}
          aria-label={`Delete ${document.name}`}
        >
          {deleteMutation.isPending ? <Spinner size="sm" /> : <Trash2 size={16} />}
        </Button>
      </div>

      <div className="flex items-center justify-between mt-auto">
        <div className="flex items-center gap-2">
          <StatusBadge status={currentStatus} />
          {deleteMutation.isError && <span className="text-xs text-danger font-medium">Delete failed</span>}
        </div>
        {isProcessing && <Spinner size="sm" />}
        {isFailed && <span title={document.error || "Processing failed"}><AlertCircle size={16} className="text-danger" /></span>}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: DocumentStatus }) {
  switch (status) {
    case 'ready':
      return <Badge className="bg-success text-white border-transparent hover:bg-success/90 uppercase tracking-wide text-[10px]">Ready</Badge>;
    case 'failed':
      return <Badge className="bg-danger text-white border-transparent hover:bg-danger/90 uppercase tracking-wide text-[10px]">Failed</Badge>;
    case 'processing':
    case 'uploading':
      return <Badge className="bg-muted text-white border-transparent animate-pulse uppercase tracking-wide text-[10px]">{status}</Badge>;
    default:
      return <Badge variant="outline" className="uppercase tracking-wide text-[10px]">{status}</Badge>;
  }
}
