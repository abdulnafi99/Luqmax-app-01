import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Berlaku ralat semasa menyambung ke sistem.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error?.includes('Missing or insufficient permissions')) {
        message = 'Akses ditolak oleh peraturan keselamatan pangkalan data.';
      } else if (parsed.error) {
        message = parsed.error;
      }
    } catch {
      if (error.message) message = error.message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] safe-area-root flex items-center justify-center p-4">
          <div className="w-full max-w-md glass-panel p-6 text-center space-y-4 border-rose-400/30">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-extrabold text-white">Sambungan Tergendala</h1>
              <p className="text-xs text-[#c8dcff] leading-relaxed">{this.state.message}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Muat semula aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
