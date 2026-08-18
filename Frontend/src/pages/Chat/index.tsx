import { useParams } from 'react-router-dom';
import { DocumentScopeChips } from '@/features/conversations/components/DocumentScopeChips';
import { EmptyState } from '@/components/ui/EmptyState';
import { MessageSquare } from 'lucide-react';
import { MessageList } from '@/features/chat/components/MessageList';
import { Composer } from '@/features/chat/components/Composer';
import { SourcePanel } from '@/features/sources/components/SourcePanel';
import { useQaStream } from '@/services/realtime/qaStream';

export default function Chat() {
  const { conversationId } = useParams();
  
  // Initialize SSE stream for this conversation
  const { sources } = useQaStream(conversationId);

  if (!conversationId) {
    return (
      <EmptyState 
        icon={<MessageSquare size={32} />} 
        title="No Chat Selected" 
        description="Select a chat from the sidebar or create a new one to begin." 
      />
    );
  }

  return (
    <div className="h-full flex flex-col bg-paper">
      {/* Chat Header */}
      <header className="h-14 border-b border-border flex items-center px-6 shrink-0">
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
