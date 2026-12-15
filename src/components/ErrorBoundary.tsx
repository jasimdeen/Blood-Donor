import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Prevents uncaught component render errors from leaving a blank white screen. */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-4">
          <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-zinc-950">
              Something went wrong
            </h1>
            <p className="text-sm text-zinc-600">
              The page encountered an unexpected error. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 min-h-[44px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
