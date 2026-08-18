import { AlertTriangle } from "lucide-react"
import { cn } from "@/utils/cn"
import { Button } from "./Button"

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({ title = "An error occurred", message, onRetry, className }: ErrorStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-8 text-center border-2 rounded-xl border-danger/20 bg-danger/5", className)}>
      <div className="mb-4 text-danger bg-danger/10 p-4 rounded-full">
        <AlertTriangle className="h-8 w-8" />
      </div>
      <h3 className="text-xl font-heading font-semibold mb-2 text-ink tracking-tight">{title}</h3>
      <p className="text-sm text-ink/70 max-w-md mb-6 leading-relaxed">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry} className="border-danger/30 text-danger hover:bg-danger/10 font-semibold rounded-full px-6">
          Try Again
        </Button>
      )}
    </div>
  )
}
