import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { conversationApi } from '@/services/api/client';
import { useRealtimeStore } from '@/store/realtimeStore';
import { type Message } from '../types';
import { AiActivityIndicator } from './AiActivityIndicator';
import { AnswerFeedback } from '@/features/feedback/components/AnswerFeedback';
import { Bookmark } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { useState, memo } from 'react';

export function MessageList({ conversationId }: { conversationId: string }) {
  const { data: conversation, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['conversations', conversationId],
    queryFn: () => conversationApi.get(conversationId),
  });

  const { isStreaming, activeQuestion, streamingTokens, sources, insufficientEvidence } = useRealtimeStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // In a real implementation, conversation.messages would contain the history.
  // We'll mock that the API returns { ...conversation, messages: [] }
  const history: Message[] = (conversation as any)?.messages || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, activeQuestion, streamingTokens]);

  if (isLoading) return <div className="flex-1 flex justify-center items-center"><Spinner /></div>;
  if (isError) return <div className="flex-1 p-4"><ErrorState message={error?.message || "Failed to load conversation history."} onRetry={() => refetch()} /></div>;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Empty State */}
        {history.length === 0 && !activeQuestion && (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in duration-500">
            <div className="w-12 h-12 bg-signal/10 rounded-xl flex items-center justify-center mb-6">
              <span className="font-heading font-bold text-signal text-xl">Q</span>
            </div>
            <h2 className="text-xl font-heading font-bold mb-2">How can I help you today?</h2>
            
            {(!conversation?.documentIds || conversation.documentIds.length === 0) ? (
              <>
                <p className="text-paper/60 mb-8 max-w-sm">
                  Upload a document, select it, and ask questions to get precise answers backed by citations.
                </p>
                <button
                  onClick={() => {
                    // Just navigate to documents page or trigger upload modal
                    window.location.href = '/documents';
                  }}
                  className="px-4 py-2 bg-signal text-paper rounded-lg font-medium hover:bg-signal-bright transition-colors focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-paper shadow-sm"
                >
                  Upload a document
                </button>
              </>
            ) : (
              <>
                <p className="text-paper/60 mb-8 max-w-sm">
                  Select a suggested question below or type your own to get started.
                </p>
                <div className="flex flex-wrap justify-center gap-3 max-w-xl">
                  {['Summarize the key points', 'What is the main argument?', 'Extract the action items', 'Explain this in simple terms'].map((q, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const store = useRealtimeStore.getState();
                        store.setRequestStarted(q);
                        conversationApi.askQuestion(conversationId, q).catch(() => {
                          store.setError('Failed to send question.');
                        });
                      }}
                      className="px-4 py-2 bg-white text-ink text-sm border border-border rounded-full hover:border-signal hover:text-signal transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-paper"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Render History */}
        {history.map((msg, idx) => (
          <MessageBubble 
            key={msg.id} 
            message={msg} 
            conversationId={conversationId} 
            previousMessageContent={msg.role !== 'user' && idx > 0 ? history[idx-1].content : undefined}
          />
        ))}

        {/* Render Active Streaming Question */}
        {activeQuestion && (
          <MessageBubble 
            message={{
              id: 'active-q',
              role: 'user',
              content: activeQuestion,
              createdAt: new Date().toISOString()
            }} 
            conversationId={conversationId}
          />
        )}

        {/* Render Active Streaming Answer or Error */}
        {activeQuestion && (
          <>
            <MessageBubble 
              message={{
                id: 'active-a',
                role: 'assistant',
                content: streamingTokens,
                createdAt: new Date().toISOString(),
                sources: sources,
                insufficientEvidence,
              }} 
              isStreaming={isStreaming}
              conversationId={conversationId}
              previousMessageContent={activeQuestion}
            />
            
            {useRealtimeStore.getState().error && (
              <div className="flex flex-col items-center justify-center gap-2 mt-4 animate-in fade-in">
                <span className="text-sm text-destructive">{useRealtimeStore.getState().error}</span>
                <button 
                  onClick={() => {
                    const store = useRealtimeStore.getState();
                    store.setRequestStarted(activeQuestion);
                    conversationApi.askQuestion(conversationId, activeQuestion).catch(() => {
                      store.setError('Retry failed. Please try again.');
                    });
                  }}
                  className="text-xs px-3 py-1.5 bg-background border border-input rounded-md hover:bg-accent transition-colors"
                >
                  Retry Request
                </button>
              </div>
            )}
          </>
        )}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}

const MessageBubble = memo(function MessageBubble({ message, isStreaming, conversationId, previousMessageContent }: { message: Message, isStreaming?: boolean, conversationId: string, previousMessageContent?: string }) {
  const isUser = message.role === 'user';

  return (
    <div className={cn("group flex gap-4", isUser ? "flex-row-reverse" : "flex-row")}>
      <div className={cn(
        "h-8 w-8 rounded flex items-center justify-center shrink-0 mt-1 font-heading font-bold text-[10px]",
        isUser ? "bg-signal text-paper" : "bg-ink text-paper"
      )}>
        {isUser ? "U" : "AI"}
      </div>
      
      <div className={cn(
        "flex flex-col gap-2 max-w-[85%]",
        isUser ? "items-end" : "items-start"
      )}>
        <div className={cn(
          "px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed",
          isUser 
            ? "bg-white text-ink rounded-2xl rounded-tr-sm border border-border" 
            : "bg-transparent text-ink/90 rounded-2xl border border-transparent px-2",
          message.insufficientEvidence && "text-muted italic border border-border bg-white"
        )}>
          {message.insufficientEvidence ? "No sufficient evidence found to answer this question." : message.content}
          {!isUser && isStreaming && <span className="inline-block w-1.5 h-4 ml-1 bg-ink animate-pulse align-middle" />}
        </div>
        
        {!isUser && isStreaming && <AiActivityIndicator />}
        
        {message.sources && message.sources.length > 0 && !isStreaming && (
          <div className="mt-1 flex items-center gap-1 animate-in fade-in duration-300">
            <button 
              className="bg-evidence px-2 py-1 rounded-sm text-ink font-mono text-xs font-semibold hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-1 focus:ring-offset-paper transition-opacity"
              onClick={() => {
                if (message.sources) {
                  const store = useRealtimeStore.getState();
                  store.reset(); // clear existing
                  message.sources.forEach(s => store.addSource(s));
                }
              }}
              aria-label={`Show ${message.sources.length} sources`}
            >
              Supported by {message.sources.length} sources
            </button>
          </div>
        )}

        {!isUser && !isStreaming && message.id && message.content && (
          <div className="flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity animate-in fade-in duration-300">
            <AnswerFeedback messageId={message.id} initialFeedback={message.feedback} />
            <BookmarkButton conversationId={conversationId} messageId={message.id} initialBookmarked={message.isBookmarked} />
            <div className="w-px h-4 bg-border mx-1" />
            <button
              onClick={() => navigator.clipboard.writeText(message.content)}
              className="h-7 px-2 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-ink hover:bg-muted rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-1 focus:ring-offset-paper"
              aria-label="Copy answer"
              title="Copy"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
              Copy
            </button>
            {previousMessageContent && (
              <button
                onClick={() => {
                  const store = useRealtimeStore.getState();
                  store.setRequestStarted(previousMessageContent);
                  conversationApi.askQuestion(conversationId, previousMessageContent).catch(() => {
                    store.setError('Failed to regenerate answer.');
                  });
                }}
                className="h-7 px-2 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-ink hover:bg-muted rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-1 focus:ring-offset-paper"
                aria-label="Regenerate answer"
                title="Regenerate"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                Regenerate
              </button>
            )}
          </div>
        )}

        {!isUser && !isStreaming && message.suggestedFollowUps && message.suggestedFollowUps.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2 animate-in fade-in duration-300 delay-150">
            {message.suggestedFollowUps.map((suggestion, idx) => (
              <button
                key={idx}
                className="text-xs bg-white hover:bg-signal/10 hover:text-signal transition-colors px-3 py-1.5 rounded-full border border-border text-ink text-left focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-1 focus:ring-offset-paper"
                onClick={() => {
                  const store = useRealtimeStore.getState();
                  if (!store.isStreaming) {
                    store.setRequestStarted(suggestion);
                    conversationApi.askQuestion(conversationId, suggestion).catch(() => {
                      store.setError('Failed to send question.');
                    });
                  }
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

function BookmarkButton({ conversationId, messageId, initialBookmarked = false }: { conversationId: string, messageId: string, initialBookmarked?: boolean }) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [isLoading, setIsLoading] = useState(false);

  const toggleBookmark = async () => {
    setIsLoading(true);
    try {
      await conversationApi.bookmarkAnswer(conversationId, messageId, !bookmarked);
      setBookmarked(!bookmarked);
    } catch (e) {
      console.error('Failed to bookmark', e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button 
      onClick={toggleBookmark}
      disabled={isLoading}
      aria-label={bookmarked ? "Remove bookmark" : "Bookmark this answer"}
      className={cn(
        "mt-2 h-7 px-2 flex items-center gap-1.5 text-xs rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-1 focus:ring-offset-paper",
        bookmarked 
          ? "text-primary bg-primary/10" 
          : "text-muted-foreground hover:text-foreground hover:bg-muted"
      )}
    >
      <Bookmark size={14} className={cn(bookmarked && "fill-current")} />
      {bookmarked ? 'Saved' : 'Save'}
    </button>
  );
}
