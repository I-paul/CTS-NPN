import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL } from '../api/client';
import { useRealtimeStore, type AiActivityStage } from '@/store/realtimeStore';

export function useQaStream(conversationId: string | undefined) {
  const store = useRealtimeStore();
  const queryClient = useQueryClient();

  // Reset store if conversation changes
  useEffect(() => {
    if (conversationId && store.conversationId !== conversationId) {
      store.reset();
      store.setConversationId(conversationId);
    }
  }, [conversationId, store]);

  const askQuestion = async (question: string) => {
    if (!conversationId) return;
    
    store.setRequestStarted(question);
    
    const token = localStorage.getItem('auth_token') || '';
    
    try {
      const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ question })
      });

      if (!response.ok) {
        throw new Error('Failed to start stream');
      }

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (!dataStr.trim()) continue;
            
            try {
              const event = JSON.parse(dataStr);
              
              switch (event.type) {
                case 'request_started':
                  // Handled locally
                  break;
                case 'ai_status':
                  store.setAiStatus(event.text as AiActivityStage);
                  break;
                case 'token':
                  store.appendToken(event.text);
                  break;
                case 'source':
                  store.addSource(event.data);
                  break;
                case 'insufficient_evidence':
                  store.setInsufficientEvidence();
                  break;
                case 'completed': {
                  const state = useRealtimeStore.getState();
                  queryClient.setQueryData(['conversations', conversationId], (oldData: any) => {
                    if (!oldData) return oldData;
                    return {
                      ...oldData,
                      messages: [
                        ...(oldData.messages || []),
                        {
                          id: `user-${Date.now()}`,
                          role: 'user',
                          content: state.activeQuestion,
                          createdAt: new Date().toISOString()
                        },
                        {
                          id: `ast-${Date.now()}`,
                          role: 'assistant',
                          content: state.streamingTokens,
                          sources: state.sources,
                          insufficientEvidence: state.insufficientEvidence,
                          createdAt: new Date().toISOString()
                        }
                      ]
                    };
                  });
                  store.setCompleted();
                  break;
                }
                case 'error':
                  store.setError(event.error || 'Connection error');
                  break;
              }
            } catch (e) {
              console.error('Error parsing SSE message', e);
            }
          }
        }
      }
    } catch (err: any) {
      store.setError(err.message || 'Connection lost. Please try again.');
    }
  };

  return { ...store, askQuestion };
}
