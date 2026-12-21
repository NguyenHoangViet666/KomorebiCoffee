import { Component, type ErrorInfo, type ReactNode } from 'react';
import { buttonClasses } from './buttonClasses';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level React ErrorBoundary so unexpected runtime or lazy-chunk failures
 * never collapse into an unrecoverable blank white screen.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Komorebi ErrorBoundary caught:', error, info.componentStack);
    }
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-line bg-surface p-8 md:p-12 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
              Komorebi Coffee · 木漏れ日
            </p>
            <h1 className="font-display text-3xl md:text-4xl text-ink leading-tight">
              Có chút gián đoạn nhẹ
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Trang vừa gặp lỗi hiển thị ngoài ý muốn. Bạn vui lòng tải lại trang hoặc quay về trang
              chủ để tiếp tục trải nghiệm.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={buttonClasses('primary', 'md')}
              >
                Tải lại trang
              </button>
              <a href="/" className={buttonClasses('secondary', 'md')}>
                Về trang chủ
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
