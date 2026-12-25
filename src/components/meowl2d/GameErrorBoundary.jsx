import { Component } from 'react';
import { Link } from 'react-router-dom';

/**
 * ErrorBoundary local para impedir pantallas negras ante fallos de renderizado en iOS 15.
 */
export class GameErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado al renderizar Meowl 2D.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    if (this.props.onReset) this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full min-h-[360px] rounded-2xl bg-portal-surface border border-portal-danger/40 p-6 flex flex-col items-center justify-center gap-3 text-center">
          <span
            className="material-symbols-outlined text-[34px] text-portal-danger"
            aria-hidden="true"
          >
            error
          </span>
          <h2 className="font-display text-base font-bold text-portal-text">
            No se pudo mostrar Meowl 2D
          </h2>
          <p className="font-portal-mono text-xs text-portal-muted max-w-md break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold hover:opacity-90"
          >
            Reintentar
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Red de seguridad visible ante fallos WebGL / runtime capturados en el visor del juego.
 */
export const RuntimeErrorOverlay = ({ error, onRetry }) => {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="absolute inset-0 z-50 bg-portal-bg/95 backdrop-blur-md p-5 flex items-center justify-center"
    >
      <div className="w-full max-w-md bg-portal-surface border border-portal-danger/45 rounded-2xl p-5 shadow-2xl flex flex-col items-center text-center gap-3">
        <span
          className="material-symbols-outlined text-[34px] text-portal-danger"
          aria-hidden="true"
        >
          warning
        </span>
        <h2 className="font-display text-base font-bold text-portal-text">
          El motor gráfico encontró un problema
        </h2>
        <p className="font-portal-mono text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl p-3 w-full break-words leading-relaxed">
          {error}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              refresh
            </span>
            <span>Reintentar</span>
          </button>
          <Link
            to="/juegos/meowl"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-text text-xs font-medium inline-flex items-center"
          >
            Volver al Hub
          </Link>
        </div>
      </div>
    </div>
  );
};
