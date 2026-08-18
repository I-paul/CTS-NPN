export interface Source {
  source_id: string;
  document_id: string;
  document_name: string;
  location: { page?: number; section?: string };
  excerpt: string;
  relevance: null; // never display raw relevance scores
}
