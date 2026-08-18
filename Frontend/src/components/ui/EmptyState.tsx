import { type ReactNode } from "react"
import { cn } from "@/utils/cn"

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-12 text-center min-h-[300px] bg-white rounded-xl border-2 border-border/50 border-dashed shadow-sm", className)}>
      {icon && <div className="mb-5 text-signal bg-signal/10 p-5 rounded-full">{icon}</div>}
      <h3 className="text-xl font-heading font-semibold mb-2 text-ink tracking-tight">{title}</h3>
      {description && <p className="text-sm text-muted max-w-sm mb-8 leading-relaxed">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
