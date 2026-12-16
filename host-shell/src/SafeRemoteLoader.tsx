import React, { Component, Suspense } from 'react';
import { type ReactNode } from 'react';

class MfeErrorBoundary extends Component<
  { name: string; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 16, border: '2px solid #ef4444', background: '#fef2f2', borderRadius: 8 }}>
          <strong>⚠️ {this.props.name} crashed</strong>
          <p style={{ margin: '8px 0 0' }}>Other micro frontends are unaffected.</p>
          <button
            style={{ marginTop: 10 }}
            onClick={() => this.setState({ hasError: false })}
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function loadSafeRemote(
  importFn: () => Promise<{ default: React.ComponentType }>,
  name: string
) {
  const LazyComponent = React.lazy(() =>
    importFn().catch(() => ({
      default: () => (
        <div style={{ padding: 16, border: '2px solid #f59e0b', background: '#fffbeb', borderRadius: 8 }}>
          <strong>🔌 {name} is offline</strong>
          <p style={{ margin: '8px 0 0' }}>Could not reach remote server, but the rest of the app still works.</p>
        </div>
      ),
    }))
  );

  return function SafeRemote() {
    return (
      <MfeErrorBoundary name={name}>
        <Suspense fallback={<div style={{ padding: 16 }}>Loading {name}...</div>}>
          <LazyComponent />
        </Suspense>
      </MfeErrorBoundary>
    );
  };
}