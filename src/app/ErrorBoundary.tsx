import React from 'react';
import { Button, Card } from '@/components/ui/primitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected rendering error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--theme-bg)]">
          <Card className="p-8 max-w-md w-full text-center space-y-4">
            <h1 className="font-heading font-bold text-lg text-[var(--theme-danger)]">Something went wrong</h1>
            <p className="text-sm text-[var(--theme-text-secondary)]">{this.state.message}</p>
            <Button onClick={() => window.location.reload()}>Reload Application</Button>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
