import React from 'react';
import { AlertTriangle, RefreshCw, Download } from 'lucide-react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[CollectIQ] Unexpected UI error:', error);
  }

  handleEmergencyBackup = () => {
    try {
      const backup = {
        exportedAt: new Date().toISOString(),
        customers: JSON.parse(localStorage.getItem('collectiq_customers_v1') || '[]'),
        invoices: JSON.parse(localStorage.getItem('collectiq_invoices_v1') || '[]'),
        promises: JSON.parse(localStorage.getItem('collectiq_promises_v1') || '[]'),
        activities: JSON.parse(localStorage.getItem('collectiq_activities_v1') || '[]'),
        settings: JSON.parse(localStorage.getItem('collectiq_settings_v1') || '{}'),
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pennyback_emergency_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-card p-6 sm:p-8 max-w-md w-full text-center shadow-subtle space-y-4">
            <div className="w-12 h-12 rounded-full bg-danger-soft text-danger-text flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-text-primary">Something went wrong</h1>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              Don't worry — all your invoices and customer records are safely stored in your browser.
              Reload the page or download an emergency backup below.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleEmergencyBackup}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-surface hover:bg-surface-subtle text-text-primary border border-border text-xs font-semibold rounded-btn transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Backup</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.assign('/today')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-text-on-primary text-xs font-semibold rounded-btn transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload PennyBack</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
