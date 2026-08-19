import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useConversations, useRenameConversation } from '../api/conversations';
import { conversationApi } from '@/services/api/client';
import { MessageSquare, Trash2, Edit2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';

function formatRelativeTime(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const diffInMs = Date.now() - date.getTime();
  const diffInMins = Math.floor(diffInMs / 60000);
  
  if (diffInMins < 1) return 'Just now';
  if (diffInMins < 60) return `${diffInMins}m ago`;
  
  const diffInHours = Math.floor(diffInMins / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  
  return date.toLocaleDateString();
}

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
        <ConversationItem 
          key={conv.id} 
          conv={conv} 
          onDelete={() => deleteMutation.mutate(conv.id)} 
        />
      ))}
    </div>
  );
}

function ConversationItem({ conv, onDelete }: { conv: any, onDelete: () => void }) {
  const renameMutation = useRenameConversation();
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(conv.title || 'New Chat');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(conv.title || 'New Chat');
    } else if (trimmed !== conv.title) {
      renameMutation.mutate({ id: conv.id, title: trimmed });
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setTitle(conv.title || 'New Chat');
      setIsEditing(false);
    }
  };

  return (
    <div className="group relative flex items-center">
      {isEditing ? (
        <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg w-full bg-paper text-ink shadow-sm relative z-10 border border-signal">
          <MessageSquare size={16} className="shrink-0 text-signal" />
          <input
            ref={inputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-sm font-medium focus:outline-none min-w-0"
            aria-label="Rename conversation"
          />
        </div>
      ) : (
        <>
          <NavLink
            to={`/chat/${conv.id}`}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full overflow-hidden focus:outline-none focus:ring-2 focus:ring-paper focus:ring-offset-1 focus:ring-offset-ink pr-14",
              isActive 
                ? "bg-signal text-paper" 
                : "text-paper/70 hover:bg-paper/10 hover:text-paper"
            )}
          >
            <MessageSquare size={16} className="shrink-0" />
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium truncate">{conv.title || 'New Chat'}</span>
              {conv.createdAt && (
                <span className={cn(
                  "text-[10px] truncate", 
                  window.location.pathname.includes(conv.id) ? "text-paper/70" : "text-paper/50 group-hover:text-paper/70"
                )}>
                  {formatRelativeTime(conv.createdAt)}
                </span>
              )}
            </div>
          </NavLink>
          
          <div className="absolute right-2 flex items-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.preventDefault();
                setIsEditing(true);
                setTitle(conv.title || 'New Chat');
              }}
              className="p-1 text-paper/70 hover:text-paper rounded-md focus:outline-none focus:ring-2 focus:ring-paper focus:ring-offset-1 focus:ring-offset-ink bg-ink/80 hover:bg-ink"
              aria-label={`Rename ${conv.title || 'New Chat'}`}
              title="Rename conversation"
            >
              <Edit2 size={14} />
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                onDelete();
              }}
              className="p-1 text-paper/70 hover:text-danger rounded-md focus:outline-none focus:ring-2 focus:ring-danger focus:ring-offset-1 focus:ring-offset-ink bg-ink/80 hover:bg-ink ml-0.5"
              aria-label={`Delete conversation ${conv.title || 'New Chat'}`}
              title="Delete conversation"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
