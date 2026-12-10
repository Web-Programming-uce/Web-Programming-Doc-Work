
import { Component } from "react";
import type { ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export function ErrorFallback({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <section
      role="alert"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-5 px-4 text-center"
      aria-labelledby="error-title"
    >
      <span
        className="grid size-16 place-items-center rounded-2xl bg-ui-surface-raised text-3xl font-bold text-ui-link"
        aria-hidden="true"
      >
        !
      </span>

      <h1
        id="error-title"
        className="text-3xl font-bold text-ui-text"
      >
        Algo salió mal
      </h1>

      <p className="max-w-md text-ui-text-muted">
        Ocurrió un error inesperado.
        Inténtalo nuevamente.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 cursor-pointer rounded-xl bg-ui-primary px-6 py-3 font-semibold text-ui-on-primary hover:bg-ui-primary-hover"
      >
        Reintentar
      </button>
    </section>
  );
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  private retry = () => {
    this.setState({
      hasError: false,
    });
  };

  render() {
    if (this.state.hasError) {
      return <ErrorFallback onRetry={this.retry} />;
    }

    return this.props.children;
  }
}
