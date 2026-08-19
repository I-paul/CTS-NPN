import { useRealtimeStore } from '@/store/realtimeStore';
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
    <div className="flex items-center gap-3 p-2.5 px-4 bg-signal/5 border border-signal/10 rounded-2xl w-fit text-sm text-signal animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="flex gap-1 items-center justify-center w-5">
        <div className="w-1.5 h-1.5 rounded-full bg-signal/60 animate-[bounce_1.4s_infinite_ease-in-out_both] [animation-delay:-0.32s]" />
        <div className="w-1.5 h-1.5 rounded-full bg-signal/60 animate-[bounce_1.4s_infinite_ease-in-out_both] [animation-delay:-0.16s]" />
        <div className="w-1.5 h-1.5 rounded-full bg-signal/60 animate-[bounce_1.4s_infinite_ease-in-out_both]" />
      </div>
      <span className="font-medium font-sans animate-pulse tracking-wide">{aiStatus || 'Thinking'}</span>
    </div>
  );
}
