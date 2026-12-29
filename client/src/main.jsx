import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './theme.css';

class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    if (import.meta.env.DEV) console.error(error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="shell" role="alert">
        <h1>We couldn’t load this page</h1>
        <p>
          Reload the page or return to the marketplace. If you were checking out, check My orders
          before placing the order again.
        </p>
        <div className="row wrap">
          <button className="action" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a className="chip" href="/listings">
            Marketplace
          </a>
          <a className="chip" href="/buyer/dashboard">
            My orders
          </a>
        </div>
      </main>
    );
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
