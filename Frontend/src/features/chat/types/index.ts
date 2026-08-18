export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  sources?: any[]; // Re-use Source type from features/sources later
  suggestedFollowUps?: string[];
  feedback?: 'helpful' | 'not-helpful';
  isBookmarked?: boolean;
  insufficientEvidence?: boolean;
}
