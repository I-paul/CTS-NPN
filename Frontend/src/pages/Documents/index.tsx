import { DocumentList } from '@/features/documents/components/DocumentList';
import { DocumentUpload } from '@/features/documents/components/DocumentUpload';

export default function Documents() {
  return (
    <div className="p-6 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-heading font-bold mb-1 text-ink tracking-tight">Knowledge Base</h1>
          <p className="text-muted text-base">Manage the documents your AI uses as evidence.</p>
        </div>
        <DocumentUpload />
      </div>
      <DocumentList />
    </div>
  );
}
