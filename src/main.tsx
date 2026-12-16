import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

/** Top-level safety net: any crash outside the arena shows a recover screen instead of a blank white page. */
class RootErrorBoundary extends Component<{ children: ReactNode }, { error: string | null; key: number }> {
  state = { error: null as string | null, key: 0 };

  static getDerivedStateFromError(error: Error) {
    return { error: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Brawlforge crashed:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100dvh', background: '#0b0d12', color: '#e7e5e4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
          <div style={{ maxWidth: 420, width: '100%', background: '#121621', border: '1px solid rgba(239,68,68,0.4)', borderRadius: 10, padding: 24 }}>
            <h1 style={{ margin: 0, fontSize: 24, color: '#fcd34d' }}>Something broke</h1>
            <p style={{ fontSize: 14, opacity: 0.8 }}>{this.state.error}</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => this.setState((s) => ({ error: null, key: s.key + 1 }))}
                style={{ padding: '8px 16px', background: '#f59e0b', color: '#0c0a09', fontWeight: 700, border: 0, borderRadius: 6, cursor: 'pointer' }}
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{ padding: '8px 16px', background: 'transparent', color: '#e7e5e4', border: '1px solid #57534e', borderRadius: 6, cursor: 'pointer' }}
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return <div key={this.state.key} style={{ display: 'contents' }}>{this.props.children}</div>;
  }
}

window.addEventListener('unhandledrejection', (e) => console.error('Unhandled promise rejection:', e.reason));

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
