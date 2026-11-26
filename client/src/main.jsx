import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('KisanSetu App Crash:', error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '30px', backgroundColor: '#F6EEDC', color: '#2A1F16', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <div style={{ maxWidth: '600px', margin: '40px auto', padding: '24px', backgroundColor: '#FDFBF7', border: '3px solid #C23B22', borderRadius: '8px', boxShadow: '4px 4px 0 #2A1F16' }}>
            <h2 style={{ color: '#C23B22', margin: '0 0 12px 0' }}>🌾 Application Error</h2>
            <p style={{ fontWeight: 'bold' }}>{this.state.error?.toString()}</p>
            <pre style={{ backgroundColor: '#FAF3E8', padding: '12px', overflowX: 'auto', fontSize: '12px', border: '1px solid #D9B98A' }}>
              {this.state.errorInfo?.componentStack || this.state.error?.stack}
            </pre>
            <button
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              style={{ marginTop: '16px', padding: '10px 20px', backgroundColor: '#E9A319', border: '2px solid #2A1F16', fontWeight: 'bold', cursor: 'pointer', borderRadius: '4px' }}
            >
              Reset App State & Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
