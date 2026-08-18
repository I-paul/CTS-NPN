import { useRealtimeStore } from '@/store/realtimeStore';
import { Spinner } from '@/components/ui/Spinner';

export function AiActivityIndicator() {
  const { isStreaming, aiStatus, error } = useRealtimeStore();

  if (error) {
    return (
      <div className="flex items-center gap-2 p-3 text-sm text-destructive bg-destructive/10 rounded-md">
        <span className="font-semibold">Error:</span> {error}
      </div>
    );
  }

  if (!isStreaming || aiStatus === 'Complete') {
    return null;
  }

  return (
    <div className="flex items-center gap-3 p-3 px-4 bg-primary/5 border border-primary/10 rounded-2xl w-fit text-sm text-primary animate-in fade-in slide-in-from-bottom-2">
      <Spinner size="sm" />
      <span className="font-medium animate-pulse">{aiStatus || 'Thinking...'}</span>
    </div>
  );
}
