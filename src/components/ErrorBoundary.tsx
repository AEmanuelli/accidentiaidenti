import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-linen px-6 py-12">
          <div className="max-w-md rounded-2xl border border-line bg-paper p-7 text-center shadow-xs">
            <h1 className="font-display text-3xl font-medium italic text-ink">
              Marò, è succiesso nu guaìo!
            </h1>
            <p className="mt-2 text-sm text-muted">
              ’E date tuoje stanno salvate. Ricareca ’a pagina pe’ turnà dinto ’o giardino.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-lg bg-sage px-5 py-2.5 text-sm font-semibold text-white hover:bg-sage-dark"
            >
              Ricareca
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
