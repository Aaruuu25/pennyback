import React from 'react';
import { useStore } from '../../store/useStore';
import { X, Undo2, CheckCircle } from 'lucide-react';

export const Toast: React.FC = () => {
  const currentToast = useStore((s) => s.currentToast);
  const dismissToast = useStore((s) => s.dismissToast);

  if (!currentToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-8 z-50 flex items-center gap-3 bg-success-soft border border-success/30 text-success-text px-4 py-3 rounded-card shadow-subtle max-w-sm transition-all animate-in fade-in slide-in-from-bottom-2"
    >
      <CheckCircle className="w-4 h-4 text-success-text flex-shrink-0" />
      <span className="text-sm font-semibold flex-1 text-text-primary">
        {currentToast.message}
      </span>
      {currentToast.undoAction && (
        <button
          type="button"
          onClick={() => {
            currentToast.undoAction?.();
            dismissToast();
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover px-2 py-1 rounded-btn bg-surface border border-border shadow-2xs tap-target focus-ring"
        >
          <Undo2 className="w-3.5 h-3.5" />
          {currentToast.undoLabel || 'Undo'}
        </button>
      )}
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss message"
        className="text-text-secondary hover:text-text-primary p-1 rounded-md focus-ring"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
