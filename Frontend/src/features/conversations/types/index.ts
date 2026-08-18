export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  documentIds: string[]; // Scope of documents
}
