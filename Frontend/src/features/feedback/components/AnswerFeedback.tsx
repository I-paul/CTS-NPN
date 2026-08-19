import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { feedbackApi } from '@/services/api/client';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { cn } from '@/utils/cn';

interface AnswerFeedbackProps {
  messageId: string;
  initialFeedback?: 'helpful' | 'not-helpful';
}

export function AnswerFeedback({ messageId, initialFeedback }: AnswerFeedbackProps) {
  const [feedbackState, setFeedbackState] = useState(initialFeedback);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingType, setPendingType] = useState<'helpful' | 'not-helpful' | null>(null);
  const [text, setText] = useState('');

  const submitMutation = useMutation({
    mutationFn: ({ type, text }: { type: 'helpful' | 'not-helpful', text?: string }) => 
      feedbackApi.submit(messageId, type, text),
    onSuccess: (_, variables) => {
      setFeedbackState(variables.type);
      setIsModalOpen(false);
      setText('');
    }
  });

  const handleInitialClick = (type: 'helpful' | 'not-helpful') => {
    if (feedbackState === type) return;
    setPendingType(type);
    setIsModalOpen(true);
  };

  const handleSkipTextAndSubmit = () => {
    if (pendingType) {
      submitMutation.mutate({ type: pendingType });
    }
  };

  const handleSubmitWithText = () => {
    if (pendingType) {
      submitMutation.mutate({ type: pendingType, text });
    }
  };

  return (
    <>
      <div className="flex items-center gap-1 mt-2">
        <Button
          variant="ghost"
          size="sm"
          className={cn("h-7 px-2 rounded-md text-muted-foreground hover:text-ink hover:bg-muted focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-1 focus:ring-offset-paper", feedbackState === 'helpful' && "text-signal bg-signal/10")}
          onClick={() => handleInitialClick('helpful')}
          disabled={submitMutation.isPending}
        >
          <ThumbsUp size={14} className={cn("mr-1.5", feedbackState === 'helpful' && "fill-current")} />
          <span className="text-xs font-medium">Helpful</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={cn("h-7 px-2 rounded-md text-muted-foreground hover:text-ink hover:bg-muted focus:outline-none focus:ring-2 focus:ring-danger focus:ring-offset-1 focus:ring-offset-paper", feedbackState === 'not-helpful' && "text-danger bg-danger/10")}
          onClick={() => handleInitialClick('not-helpful')}
          disabled={submitMutation.isPending}
        >
          <ThumbsDown size={14} className={cn("mr-1.5", feedbackState === 'not-helpful' && "fill-current")} />
          <span className="text-xs font-medium">Not Helpful</span>
        </Button>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={pendingType === 'helpful' ? "What was helpful?" : "What went wrong?"}
        description="Optional feedback helps improve the model."
      >
        <div className="space-y-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tell us more (optional)..."
            className="w-full min-h-[100px] p-3 text-sm rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none"
            disabled={submitMutation.isPending}
          />
          {submitMutation.isError && (
            <p className="text-xs text-destructive">Failed to submit feedback. Please try again.</p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={handleSkipTextAndSubmit} disabled={submitMutation.isPending}>
              Skip
            </Button>
            <Button onClick={handleSubmitWithText} disabled={submitMutation.isPending}>
              {submitMutation.isPending ? 'Submitting...' : 'Submit'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
