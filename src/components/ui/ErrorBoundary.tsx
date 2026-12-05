import { AlertCircle } from 'lucide-react';
import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

import i18n from '@/i18n';

import { cardClass, primaryButtonClass } from './styles';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : '',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error:', error, info.componentStack);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className={`${cardClass} max-w-md w-full text-center`}>
          <AlertCircle className="size-9 text-ink mx-auto mb-3" />
          <h2 className="text-base font-bold text-ink">{i18n.t('errorBoundary.title')}</h2>
          <p className="text-xs text-ink-soft mt-1.5">
            {this.state.errorMessage || i18n.t('errorBoundary.fallbackMessage')}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={`mt-4 ${primaryButtonClass}`}
          >
            {i18n.t('errorBoundary.reload')}
          </button>
        </div>
      </div>
    );
  }
}
