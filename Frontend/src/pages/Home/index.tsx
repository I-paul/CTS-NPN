import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FileText, Plus, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useConversations } from '@/features/conversations/api/conversations';
import { useDocuments } from '@/features/documents/api/documents';
import { Spinner } from '@/components/ui/Spinner';

export default function Home() {
  const navigate = useNavigate();
  const { data: conversations, isLoading: isLoadingChats } = useConversations();
  const { data: documentsData, isLoading: isLoadingDocs } = useDocuments();
  
  const docs = documentsData || [];
  const chats = conversations || [];

  return (
    <div className="flex-1 p-8 md:p-12 max-w-6xl mx-auto w-full">
      <div className="mb-10">
        <h1 className="text-3xl font-heading font-bold tracking-tight mb-2">Dashboard</h1>
        <p className="text-muted-foreground text-lg">Welcome back. Pick up where you left off or start something new.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Quick Actions */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Quick Actions</h2>
          <Card className="p-6 shadow-sm border-border/60 hover:shadow-md transition-shadow">
            <EmptyState 
              icon={<MessageSquare size={36} className="text-blue-500" />}
              title="Start a new chat"
              description="Ask questions about your uploaded documents to extract insights."
              action={
                <Button onClick={() => navigate('/chat')} className="gap-2 mt-2 w-full">
                  <Plus size={18} /> New Conversation
                </Button>
              }
              className="border-none bg-transparent min-h-0 py-4"
            />
          </Card>

          <Card className="p-6 shadow-sm border-border/60 hover:shadow-md transition-shadow">
            <EmptyState 
              icon={<FileText size={36} className="text-purple-500" />}
              title="Add knowledge"
              description="Upload more documents to expand your AI's context."
              action={
                <Button variant="secondary" onClick={() => navigate('/documents')} className="gap-2 mt-2 w-full">
                  <Plus size={18} /> Upload Document
                </Button>
              }
              className="border-none bg-transparent min-h-0 py-4"
            />
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Recent Activity</h2>
          
          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="font-medium text-sm text-slate-500 mb-3 uppercase tracking-wider">Recent Chats</h3>
              {isLoadingChats ? (
                <Spinner />
              ) : chats.length > 0 ? (
                <ul className="space-y-2">
                  {chats.slice(0, 3).map((chat: any) => (
                    <li key={chat.id}>
                      <button 
                        onClick={() => navigate(`/chat/${chat.id}`)}
                        className="w-full text-left p-3 hover:bg-slate-50 rounded-md border border-transparent hover:border-slate-200 transition-colors flex items-center justify-between"
                      >
                        <span className="truncate font-medium">{chat.title || 'New Conversation'}</span>
                        <span className="text-xs text-slate-400 shrink-0 ml-2">
                          {new Date(chat.createdAt || chat.created_at).toLocaleDateString()}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-slate-500 py-2">No recent chats.</div>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-medium text-sm text-slate-500 mb-3 uppercase tracking-wider">Recent Documents</h3>
              {isLoadingDocs ? (
                <Spinner />
              ) : docs.length > 0 ? (
                <ul className="space-y-2">
                  {docs.slice(0, 3).map((doc: any) => (
                    <li key={doc.id} className="p-3 hover:bg-slate-50 rounded-md border border-transparent flex items-center justify-between">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <FileText size={16} className="text-slate-400 shrink-0" />
                        <span className="truncate text-sm font-medium">{doc.filename}</span>
                      </div>
                      <span className="text-xs text-slate-400 shrink-0 ml-4">
                        {new Date(doc.createdAt || doc.created_at).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-slate-500 py-2">No uploaded documents.</div>
              )}
              {docs.length > 0 && (
                <Button variant="ghost" size="sm" className="w-full mt-2 text-blue-600" onClick={() => navigate('/documents')}>
                  View all documents
                </Button>
              )}
            </Card>
          </div>
        </div>

      </div>
    </div>
  );
}
