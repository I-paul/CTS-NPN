import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SendHorizontal, GitCompare } from 'lucide-react';
import { useQaStream } from '@/services/realtime/qaStream';

export function Composer({ conversationId }: { conversationId: string }) {
  const [input, setInput] = useState('');
  const { isStreaming, askQuestion } = useQaStream(conversationId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    const question = input.trim();
    setInput('');
    
    // The SSE connection will start reading tokens
    await askQuestion(question);
  };

  return (
    <form 
      onSubmit={handleSubmit}
      className="p-4 bg-paper border-t border-border"
    >
      <div className="max-w-4xl mx-auto flex items-center gap-2 mb-2 px-1">
        <Button 
          variant="secondary" 
          size="sm" 
          className="text-xs h-7 rounded-full text-muted-foreground hover:text-ink font-medium"
          onClick={() => {
             const q = "Compare the key differences between the documents.";
             askQuestion(q);
          }}
          disabled={isStreaming}
          type="button"
        >
          <GitCompare size={12} className="mr-1.5" />
          Compare Documents
        </Button>
      </div>
      <div className="relative max-w-4xl mx-auto flex items-end gap-2">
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
            placeholder="Ask a question about your documents..."
            className="w-full bg-transparent border-0 resize-none py-3 px-4 min-h-[52px] max-h-64 focus:ring-0 focus:outline-none text-base disabled:opacity-50 disabled:cursor-not-allowed"
            rows={1}
            disabled={isStreaming}
            aria-label="Message input"
            autoFocus
          />
        </div>
        <Button 
          type="submit" 
          size="icon" 
          disabled={!input.trim() || isStreaming}
          className="h-[52px] w-[52px] shrink-0 rounded-xl bg-signal hover:bg-signal-bright text-paper disabled:opacity-50 disabled:bg-muted disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-paper transition-colors"
          aria-label="Send message"
        >
          <SendHorizontal size={20} className={isStreaming ? "animate-pulse" : ""} />
        </Button>
      </div>
    </form>
  );
}
