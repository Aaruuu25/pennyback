import React, { useState } from 'react';
import { X, StickyNote } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Customer } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  invoiceId?: string;
}

export const AddNoteModal: React.FC<Props> = ({ isOpen, onClose, customer, invoiceId }) => {
  const addActivity = useStore((s) => s.addActivity);
  const showToast = useStore((s) => s.showToast);
  const [noteText, setNoteText] = useState('');
  const [error, setError] = useState('');

  if (!isOpen || !customer) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) {
      setError('Please enter a note');
      return;
    }

    addActivity(customer.id, noteText.trim(), 'note', invoiceId);
    showToast(`Note added to ${customer.name}`);
    setNoteText('');
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-surface border border-border rounded-card w-full max-w-md p-6 shadow-subtle">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <div className="flex items-center gap-2">
            <StickyNote className="w-5 h-5 text-primary" />
            <h2 id="note-modal-title" className="text-base font-bold text-text-primary">
              Add note for {customer.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary p-1 rounded-md focus-ring"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="note-input" className="block text-xs font-semibold text-text-primary mb-1">
              Note / Call details
            </label>
            <textarea
              id="note-input"
              rows={4}
              placeholder="e.g. Called owner at 11 AM; confirmed goods arrived in good condition, waiting on retail recoveries..."
              value={noteText}
              onChange={(e) => {
                setNoteText(e.target.value);
                setError('');
              }}
              className="w-full text-sm p-3 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-info focus:ring-offset-2"
            />
            {error && <p className="text-xs text-danger-text mt-1">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary rounded-btn hover:bg-surface-subtle transition-colors tap-target focus-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-text-on-primary bg-primary hover:bg-primary-hover rounded-btn shadow-xs transition-colors tap-target focus-ring"
            >
              Save note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
