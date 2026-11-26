import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: '/', description: 'Focus search anywhere' },
    { key: 'n', description: 'Create new invoice' },
    { key: 'r', description: 'Draft reminder for focused card on Today screen' },
    { key: 'Esc', description: 'Close any open modal or dialog' },
    { key: '?', description: 'Open this shortcuts help' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-surface border border-border rounded-card w-full max-w-md p-6 shadow-subtle">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-primary" />
            <h2 id="shortcuts-title" className="text-base font-bold text-text-primary">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary p-1 rounded-md"
            aria-label="Close keyboard shortcuts"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="space-y-3">
          {shortcuts.map((sc) => (
            <li key={sc.key} className="flex items-center justify-between py-1 border-b border-border/40 last:border-none">
              <span className="text-sm text-text-secondary">{sc.description}</span>
              <kbd className="px-2.5 py-1 text-xs font-mono font-semibold bg-surface-subtle border border-border text-text-primary rounded-md shadow-xs">
                {sc.key}
              </kbd>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-primary text-text-on-primary text-sm font-semibold rounded-btn hover:bg-primary-hover focus-ring transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
