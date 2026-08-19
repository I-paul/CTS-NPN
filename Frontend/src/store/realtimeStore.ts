import { create } from 'zustand';
import { type Source } from '@/features/sources/types';

export type AiActivityStage = 'Thinking...' | 'Searching your documents...' | 'Checking relevant sections...' | 'Writing answer...' | 'Working through your documents...' | 'generating' | 'Complete';

interface RealtimeState {
  isStreaming: boolean;
  activeQuestion: string | null;
  streamingTokens: string;
  aiStatus: AiActivityStage | null;
  sources: Source[];
  error: string | null;
  conversationId: string | null;
  insufficientEvidence: boolean;
  
  // Actions
  setRequestStarted: (question: string) => void;
  setAiStatus: (status: AiActivityStage) => void;
  appendToken: (token: string) => void;
  addSource: (source: Source) => void;
  setCompleted: () => void;
  setError: (error: string) => void;
  reset: () => void;
  setConversationId: (id: string) => void;
  setInsufficientEvidence: () => void;
}

export const useRealtimeStore = create<RealtimeState>((set) => ({
  isStreaming: false,
  activeQuestion: null,
  streamingTokens: '',
  aiStatus: null,
  sources: [],
  error: null,
  conversationId: null,
  insufficientEvidence: false,

  setRequestStarted: (question) => set({ 
    isStreaming: true, 
    activeQuestion: question, 
    streamingTokens: '', 
    aiStatus: 'Thinking...',
    sources: [],
    error: null,
    insufficientEvidence: false
  }),
  setAiStatus: (status) => set({ aiStatus: status }),
  appendToken: (token) => set((state) => ({ streamingTokens: state.streamingTokens + token })),
  addSource: (source) => set((state) => ({ sources: [...state.sources, source] })),
  setCompleted: () => set({ isStreaming: false, aiStatus: 'Complete', activeQuestion: null, streamingTokens: '' }),
  setError: (error) => set({ isStreaming: false, error }),
  setConversationId: (id) => set({ conversationId: id }),
  setInsufficientEvidence: () => set({ insufficientEvidence: true }),
  reset: () => set({
    isStreaming: false,
    activeQuestion: null,
    streamingTokens: '',
    aiStatus: null,
    sources: [],
    error: null,
    insufficientEvidence: false
  }),
}));
