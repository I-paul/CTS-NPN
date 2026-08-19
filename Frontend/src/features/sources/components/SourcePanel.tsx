import { type Source } from '../types';
import { FileText, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';

export function SourcePanel({ sources }: { sources: Source[] }) {
  if (!sources?.length) return null;

  const groupedSources = sources.reduce((acc, source) => {
    const key = source.document_name || 'Unknown Document';
    if (!acc[key]) acc[key] = [];
    acc[key].push(source);
    return acc;
  }, {} as Record<string, Source[]>);

  return (
    <div className="w-80 border-l border-border bg-white overflow-y-auto flex-shrink-0 h-full p-6 flex flex-col gap-6">
      <h3 className="font-heading font-semibold text-lg flex items-center gap-2 text-ink">
        <FileText size={18} className="text-signal" /> 
        Sources ({sources.length})
      </h3>
      <div className="flex flex-col gap-6">
        {Object.entries(groupedSources).map(([docName, docSources], idx) => (
          <div key={docName} className="space-y-3">
            <h4 className="text-xs font-semibold text-muted uppercase tracking-wider">{docName}</h4>
            <div className="flex flex-col gap-3">
              {docSources.map((source, sIdx) => (
                <SourceCard key={source.source_id || `${idx}-${sIdx}`} source={source} index={sIdx} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SourceCard({ source, index }: { source: Source; index: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={cn("text-sm overflow-hidden bg-paper rounded-lg border shadow-sm transition-all duration-200", expanded ? "border-evidence shadow-md" : "border-border hover:border-evidence/50")}>
      <button 
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="w-full flex items-start gap-2 p-3 hover:bg-ink/5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-evidence focus:ring-offset-0"
      >
        <span className="bg-evidence text-ink text-[10px] font-mono font-bold rounded h-5 w-5 flex items-center justify-center shrink-0 mt-0.5">
          {index + 1}
        </span>
        <div className="flex-1 overflow-hidden">
          <p className="font-medium truncate text-xs text-ink">Excerpt {index + 1}</p>
          {(source.location?.page || source.location?.section) && (
            <p className="text-[10px] text-muted mt-0.5 font-mono">
              {source.location.page ? `Page ${source.location.page}` : ''}
              {source.location.page && source.location.section ? ', ' : ''}
              {source.location.section}
            </p>
          )}
        </div>
        <ChevronRight size={14} className={cn("text-muted shrink-0 transition-transform mt-1", expanded && "rotate-90")} />
      </button>
      
      {expanded && (
        <div className="p-3 pt-0 text-ink/80 bg-ink/5 border-t border-evidence/20 border-l-4 border-l-evidence text-xs font-mono leading-relaxed break-words">
          "{source.excerpt}"
        </div>
      )}
    </div>
  );
}
