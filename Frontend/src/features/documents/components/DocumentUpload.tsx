import React, { useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Upload } from 'lucide-react';
import { useUploadDocument } from '../api/documents';
import { Spinner } from '@/components/ui/Spinner';

export function DocumentUpload() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadMutation = useUploadDocument();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
      // reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept=".pdf,.txt,.md,.csv"
      />
      <Button 
        onClick={() => fileInputRef.current?.click()} 
        disabled={uploadMutation.isPending}
        className="gap-2 shadow-sm font-semibold bg-signal hover:bg-signal-bright text-paper rounded-full px-6 py-2 h-auto disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-paper transition-all"
      >
        {uploadMutation.isPending ? <Spinner size="sm" className="mr-1" /> : <Upload size={18} strokeWidth={2} />}
        {uploadMutation.isPending ? 'Uploading...' : 'Upload Document'}
      </Button>
    </div>
  );
}
