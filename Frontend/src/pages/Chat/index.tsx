import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { DocumentScopeChips } from '@/features/conversations/components/DocumentScopeChips';
import { ChatHeaderTitle } from '@/features/chat/components/ChatHeaderTitle';
import { MessageList } from '@/features/chat/components/MessageList';
import { Composer } from '@/features/chat/components/Composer';
import { SourcePanel } from '@/features/sources/components/SourcePanel';
import { useQaStream } from '@/services/realtime/qaStream';

export default function Chat() {
  const { conversationId } = useParams();
  const location = useLocation();
  const { sources, askQuestion } = useQaStream(conversationId);
  const [hasSentInitial, setHasSentInitial] = useState(false);

  useEffect(() => {
    if (conversationId && location.state?.initialQuestion && !hasSentInitial) {
      setHasSentInitial(true);
      // Clean up state so we don't resend on reload
      window.history.replaceState({}, '');
      
      // We must defer slightly to let the stream connect cleanly if needed
      setTimeout(() => {
        askQuestion(location.state.initialQuestion);
      }, 0);
    }
  }, [conversationId, location.state, hasSentInitial, askQuestion]);

  if (!conversationId) {
    return <NewChatView />;
  }

  return (
    <div className="h-full flex flex-col bg-paper">
      {/* Chat Header */}
      <header className="h-14 border-b border-border flex items-center px-6 shrink-0 gap-4">
        <ChatHeaderTitle conversationId={conversationId} />
        <DocumentScopeChips conversationId={conversationId} />
      </header>

      {/* Chat Messages / Workspace */}
      <div className="flex-1 overflow-hidden flex">
        <div className="flex-1 flex flex-col relative">
          <MessageList conversationId={conversationId} />
          <Composer conversationId={conversationId} />
        </div>
        
        {/* Source Panel (Collapsible/Conditional based on sources) */}
        {sources && sources.length > 0 && (
          <SourcePanel sources={sources} />
        )}
      </div>
    </div>
  );
}

import { useCreateConversation } from '@/features/conversations/api/conversations';
import { Button } from '@/components/ui/Button';
import { SendHorizontal } from 'lucide-react';

function NewChatView() {
  const [input, setInput] = useState('');
  const createMutation = useCreateConversation();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || createMutation.isPending) return;

    createMutation.mutate(undefined, {
      onSuccess: (data) => {
        const convId = data?.conversation?.id || data?.id;
        if (convId) {
          // Just navigate and pass the initial question to let Chat component handle it
          navigate(`/chat/${convId}`, { state: { initialQuestion: input.trim() } });
        }
      }
    });
  };

  return (
    <div className="h-full flex flex-col bg-paper items-center justify-center p-6">
      <div className="max-w-3xl w-full space-y-8 text-center">
        <div className="space-y-4 mb-8">
          <div className="w-16 h-16 bg-ink text-paper rounded-2xl flex items-center justify-center font-heading font-bold text-3xl mx-auto shadow-md">
            Q
          </div>
          <h1 className="font-heading text-2xl font-bold text-ink">What do you want to know?</h1>
          <p className="text-muted-foreground">Ask anything about your documents to get started.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="relative flex items-end gap-2 max-w-2xl mx-auto w-full">
          <div className="relative flex-1 bg-white rounded-xl border border-border focus-within:ring-2 focus-within:ring-signal focus-within:border-signal transition-all shadow-sm">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Ask a question..."
              className="w-full bg-transparent border-0 resize-none py-4 px-5 min-h-[60px] max-h-64 focus:ring-0 focus:outline-none text-base disabled:opacity-50 disabled:cursor-not-allowed"
              rows={1}
              disabled={createMutation.isPending}
              aria-label="Message input"
            />
          </div>
          <Button 
            type="submit" 
            size="icon" 
            disabled={!input.trim() || createMutation.isPending}
            className="h-[60px] w-[60px] shrink-0 rounded-xl bg-signal hover:bg-signal-bright text-paper disabled:opacity-50 disabled:bg-muted disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-paper transition-colors"
            aria-label="Send message"
          >
            <SendHorizontal size={24} className={createMutation.isPending ? "animate-pulse" : ""} />
          </Button>
        </form>
      </div>
    </div>
  );
}
