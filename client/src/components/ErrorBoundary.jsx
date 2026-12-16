import { Component } from 'react';
import '../styles/error.css';

// Si algo falla dentro de la app, enseña un mensaje sencillo en vez de la pantalla en blanco.
// No mostramos error.message ni hacemos console.log con datos (guía de Ciber, temas 7 y 13).
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-screen" role="alert">
          <div className="error-card">
            <h1>Algo ha fallado</h1>
            <p>Recarga la página. Si sigue pasando, avisa al equipo.</p>
            <button type="button" onClick={() => window.location.reload()}>
              Recargar
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}