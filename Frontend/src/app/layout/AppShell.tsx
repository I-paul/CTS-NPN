import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FileText, Settings as SettingsIcon, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ConversationList } from '@/features/conversations/components/ConversationList';
import { useCreateConversation } from '@/features/conversations/api/conversations';


export function AppShell() {
  const createMutation = useCreateConversation();
  const navigate = useNavigate();

  const handleNewChat = () => {
    createMutation.mutate(undefined, {
      onSuccess: (data) => {
        if (data?.conversation?.id) {
          navigate(`/chat/${data.conversation.id}`);
        } else if (data?.id) {
          navigate(`/chat/${data.id}`);
        }
      }
    });
  };

  return (
    <div className="flex h-screen w-full bg-paper text-ink overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-ink text-paper flex flex-col shrink-0">
        <div className="p-6 pb-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-paper text-ink rounded flex items-center justify-center font-heading font-bold text-lg">
            Q
          </div>
          <span className="font-heading font-bold text-xl tracking-tight">Q&A App</span>
        </div>
        
        <div className="px-4 pb-4">
          <button
            onClick={handleNewChat}
            disabled={createMutation.isPending}
            className="flex items-center gap-2 w-full justify-center px-4 py-2.5 bg-signal text-paper rounded-lg hover:bg-signal-bright transition-colors shadow-sm disabled:opacity-50 font-semibold focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-ink"
          >
            <Plus size={18} />
            <span>New Chat</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 space-y-6 mt-2">
          <div className="space-y-1 pb-4 border-b border-paper/10">
            <NavItem to="/documents" icon={<FileText size={18} />} label="Documents" />
          </div>

          <div className="pb-4 border-b border-paper/10">
            <h3 className="text-xs font-semibold text-paper/50 uppercase tracking-wider mb-3 px-3">Recent Chats</h3>
            <ConversationList />
          </div>
        </nav>

        <div className="p-4 border-t border-paper/10">
          <NavItem to="/settings" icon={<SettingsIcon size={18} />} label="Settings" />
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-paper text-ink">
        <Outlet />
      </main>
    </div>
  );
}

function NavItem({ to, icon, label, exact = false }: { to: string, icon: React.ReactNode, label: string, exact?: boolean }) {
  return (
    <NavLink
      to={to}
      end={exact}
      className={({ isActive }) => cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors font-medium focus:outline-none focus:ring-2 focus:ring-paper focus:ring-offset-1 focus:ring-offset-ink",
        isActive 
          ? "bg-signal text-paper" 
          : "text-paper/70 hover:bg-paper/10 hover:text-paper"
      )}
    >
      {icon}
      {label}
    </NavLink>
  );
}
