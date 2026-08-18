export type DocumentStatus = 'uploading' | 'processing' | 'ready' | 'failed';

export interface Document {
  id: string;
  name: string;
  status: DocumentStatus;
  size: number;
  createdAt: string;
  error?: string;
}
