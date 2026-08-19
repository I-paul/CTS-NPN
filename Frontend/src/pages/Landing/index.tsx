import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-paper text-ink font-sans selection:bg-signal selection:text-paper">
      
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-ink text-paper rounded flex items-center justify-center font-heading font-bold text-lg">
            Q
          </div>
          <span className="font-heading font-bold text-xl tracking-tight">Q&A App</span>
        </div>
        <nav>
          <Button onClick={() => navigate('/login')} className="px-6 rounded-full font-semibold focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-paper">
            Sign In
          </Button>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 py-20 lg:py-32 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        
        {/* Copy */}
        <div className="space-y-8">
          <h1 className="font-heading text-5xl lg:text-3xl font-bold leading-tight tracking-tight">
            Stop guessing. <br/>
            Start knowing with <span className="text-signal">evidence-backed</span> answers.
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">
            Upload your documents, ask complex questions, and get instant answers powered by AI. Every claim is strictly grounded in your files with precise, clickable citations. 
          </p>
          <div className="pt-4 flex items-center gap-4">
            <Button onClick={() => navigate('/login')} size="lg" className="px-8 rounded-full font-semibold bg-signal hover:bg-signal-bright transition-colors text-paper focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2 focus:ring-offset-paper">
              Get Started
            </Button>
          </div>
        </div>

        {/* Interaction Mock */}
        <div className="relative">
          {/* Decorative background element */}
          <div className="absolute -inset-4 bg-ink/5 rounded-3xl -z-10 transform rotate-2"></div>
          
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-border flex flex-col">
            {/* Mock Header */}
            <div className="bg-ink text-paper px-4 py-3 flex items-center gap-3">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-paper/20"></div>
                <div className="w-3 h-3 rounded-full bg-paper/20"></div>
                <div className="w-3 h-3 rounded-full bg-paper/20"></div>
              </div>
              <div className="text-xs font-mono opacity-60">session_id: 8f92a1</div>
            </div>

            {/* Mock Chat */}
            <div className="p-6 space-y-6">
              
              {/* User Question */}
              <div className="flex justify-end">
                <div className="bg-paper border border-border px-4 py-3 rounded-2xl rounded-tr-sm max-w-[85%]">
                  <p className="text-sm font-medium">What is the Q3 revenue growth according to the financial report?</p>
                </div>
              </div>

              {/* AI Answer */}
              <div className="flex justify-start">
                <div className="pr-12">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 bg-ink text-paper rounded flex items-center justify-center font-heading font-bold text-[10px]">
                      AI
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-ink/90">
                    The Q3 revenue growth was exceptionally strong, driven by enterprise sales. According to the report, revenue grew by <span className="bg-evidence text-ink px-1 rounded-sm font-medium">34% year-over-year</span> reaching $142M in total bookings.
                  </p>
                </div>
              </div>

              {/* Mock Source Panel snippet */}
              <div className="mt-8 border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Evidence Cited</p>
                <div className="bg-paper p-3 rounded border border-border/50 border-l-4 border-l-evidence cursor-pointer hover:bg-ink/5 transition-colors">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium">financial_report_q3.pdf</span>
                    <span className="text-[10px] font-mono text-muted-foreground">Page 12</span>
                  </div>
                  <p className="text-xs font-mono text-ink/70 line-clamp-2">
                    "...driven by a surge in enterprise renewals, Q3 revenue saw a <span className="bg-evidence text-ink">34% year-over-year</span> growth, closing the quarter at $142M..."
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>

      </main>

    </div>
  );
}
