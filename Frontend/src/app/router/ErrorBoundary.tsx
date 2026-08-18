import { useRouteError } from 'react-router-dom';

export function ErrorBoundary() {
  const error = useRouteError() as any;

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-foreground">
      <div className="mx-auto max-w-md text-center">
        <h1 className="text-4xl font-bold mb-4">Oops!</h1>
        <p className="text-lg text-muted-foreground mb-4">Sorry, an unexpected error has occurred.</p>
        <div className="bg-muted p-4 rounded-md text-left overflow-auto max-h-[300px]">
          <code className="text-sm">
            {error?.statusText || error?.message || 'Unknown Error'}
          </code>
        </div>
      </div>
    </div>
  );
}
