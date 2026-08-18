import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useConversations } from '../api/conversations';
import { conversationApi } from '@/services/api/client';
import { MessageSquare, Trash2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';

export function ConversationList() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const { data: conversations, isLoading, isError, error, refetch } = useConversations();

  const deleteMutation = useMutation({
    mutationFn: conversationApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      // If we just deleted the active conversation, navigate away
      if (location.pathname.includes(deleteMutation.variables as string)) {
        navigate('/');
      }
    }
  });

  if (isLoading) return <div className="flex justify-center p-4"><Spinner /></div>;
  if (isError) return <div className="p-4"><ErrorState message={error?.message || "Failed to load conversations."} onRetry={() => refetch()} /></div>;

  if (!conversations?.length) {
    return (
      <div className="px-4 py-8 text-center flex flex-col items-center border border-dashed border-paper/10 rounded-lg mx-3">
        <MessageSquare size={24} className="text-paper/30 mb-2" />
        <p className="text-sm font-medium text-paper/80 mb-1">No chats yet</p>
        <p className="text-xs text-paper/50">Start a new conversation</p>
      </div>
    );
  }

  return (
    <div className="space-y-1 px-1">
      {conversations.map((conv: any) => (
        <div key={conv.id} className="group relative flex items-center">
          <NavLink
            to={`/chat/${conv.id}`}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full overflow-hidden text-sm font-medium",
              isActive 
                ? "bg-signal text-paper" 
                : "text-paper/70 hover:bg-paper/10 hover:text-paper"
            )}
          >
            <MessageSquare size={16} className="shrink-0" />
            <span className="truncate">{conv.title || 'New Chat'}</span>
          </NavLink>
          
          <button
            onClick={(e) => {
              e.preventDefault();
              deleteMutation.mutate(conv.id);
            }}
            className="absolute right-2 opacity-0 group-hover:opacity-100 p-1 text-paper/70 hover:text-danger bg-ink rounded-md transition-opacity"
            title="Delete conversation"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
