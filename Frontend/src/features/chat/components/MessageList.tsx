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
        {/* Render History */}
        {history.map((msg) => (
          <MessageBubble key={msg.id} message={msg} conversationId={conversationId} />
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

const MessageBubble = memo(function MessageBubble({ message, isStreaming, conversationId }: { message: Message, isStreaming?: boolean, conversationId: string }) {
  const isUser = message.role === 'user';

  return (
    <div className={cn("flex gap-4", isUser ? "flex-row-reverse" : "flex-row")}>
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
          <div className="mt-1 flex items-center gap-1">
            <span className="bg-evidence px-2 py-1 rounded-sm text-ink font-mono text-xs font-semibold cursor-pointer hover:opacity-90">
              Supported by {message.sources.length} sources
            </span>
          </div>
        )}

        {!isUser && !isStreaming && message.id && message.content && (
          <div className="flex items-center gap-2">
            <AnswerFeedback messageId={message.id} initialFeedback={message.feedback} />
            <BookmarkButton conversationId={conversationId} messageId={message.id} initialBookmarked={message.isBookmarked} />
          </div>
        )}

        {!isUser && !isStreaming && message.suggestedFollowUps && message.suggestedFollowUps.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.suggestedFollowUps.map((suggestion, idx) => (
              <button
                key={idx}
                className="text-xs bg-white hover:bg-signal/10 hover:text-signal transition-colors px-3 py-1.5 rounded-full border border-border text-ink text-left"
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
      className={cn(
        "mt-2 h-7 px-2 flex items-center gap-1.5 text-xs rounded-md transition-colors",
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
