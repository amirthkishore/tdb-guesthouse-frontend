import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected render or lazy-chunk loading errors so users see a clear
 * recovery option instead of a blank screen.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error UI is displayed to the user; hook monitoring here in production.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-lg rounded-2xl border border-maroon-200 bg-white p-6 text-center shadow-sm"
        >
          <h2 className="text-lg font-bold text-maroon-900">
            Something went wrong
          </h2>
          <p className="mt-2 text-sm text-stone-700">
            An unexpected error occurred while loading this page. Please reload and try again.
          </p>
          <div className="mt-5">
            <Button onClick={() => window.location.reload()}>Reload Page</Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
