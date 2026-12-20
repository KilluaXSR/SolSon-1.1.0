import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(err: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: err instanceof Error ? err.message : 'Unexpected render error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] w-full flex items-center justify-center p-6 bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
          <div className="max-w-md w-full rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-6 flex flex-col gap-3">
            <h1 className="font-display text-base font-semibold">SolSon</h1>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-start min-h-[40px] px-4 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
