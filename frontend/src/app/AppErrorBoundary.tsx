import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button, ErrorState, PageHeader } from "../components/ui";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main id="contenido">
        <PageHeader
          title="Error inesperado"
          description="La pantalla no pudo mostrarse."
        />
        <ErrorState
          title="Ocurrió un problema al mostrar esta vista"
          description="Podés intentar recuperarla. Si el problema continúa, recargá la página."
          action={
            <Button
              onClick={() => {
                this.setState({ hasError: false });
              }}
            >
              Reintentar
            </Button>
          }
        />
      </main>
    );
  }
}
