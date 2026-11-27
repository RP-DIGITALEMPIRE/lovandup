import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { STORAGE_KEY } from '../../config/brand';

interface State {
  error: Error | null;
}

/** Filet de sécurité : affiche un écran de secours au lieu d'une page blanche. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[lov&Up] Erreur inattendue', error, info.componentStack);
  }

  private reset = () => {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 bg-paper p-8 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-card bg-primary/12 text-primary">
          <AlertTriangle size={28} />
        </span>
        <h1 className="text-2xl font-semibold">Oups, quelque chose a coincé</h1>
        <p className="text-sm text-muted">{this.state.error.message}</p>
        <div className="flex w-full flex-col gap-2">
          <button className="btn-primary" onClick={() => window.location.reload()}>
            Recharger
          </button>
          <button className="btn-ghost" onClick={this.reset}>
            Réinitialiser les données locales
          </button>
        </div>
      </div>
    );
  }
}
