import { useConversation } from '@/features/conversations/api/conversations';

export function ChatHeaderTitle({ conversationId }: { conversationId: string }) {
  const { data: conversation } = useConversation(conversationId);

  if (!conversation) return null;

  return (
    <div className="flex items-center gap-2 max-w-sm min-w-0 pr-4">
      <h2 className="text-sm font-medium truncate" title={conversation.title || 'New Conversation'}>
        {conversation.title || 'New Conversation'}
      </h2>
    </div>
  );
}
