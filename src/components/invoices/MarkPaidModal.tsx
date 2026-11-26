import React, { useState, useEffect } from 'react';
import { X, CheckCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Invoice } from '../../types';
import { formatINR, getOutstanding } from '../../lib/business-logic';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
}

export const MarkPaidModal: React.FC<Props> = ({ isOpen, onClose, invoice }) => {
  const markPaid = useStore((s) => s.markPaid);
  const customers = useStore((s) => s.customers);

  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (invoice) {
      const outstanding = getOutstanding(invoice);
      setPaymentAmount(outstanding);
      setNote('');
      setError('');
    }
  }, [invoice, isOpen]);

  if (!isOpen || !invoice) return null;

  const customer = customers.find((c) => c.id === invoice.customerId);
  const outstanding = getOutstanding(invoice);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = Number(paymentAmount);
    if (!amountVal || amountVal <= 0) {
      setError('Please enter a valid payment amount');
      return;
    }
    if (amountVal > outstanding) {
      setError(`Payment cannot exceed outstanding balance of ${formatINR(outstanding)}`);
      return;
    }

    markPaid(invoice.id, amountVal, note.trim());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mark-paid-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-surface border border-border rounded-card w-full max-w-md p-6 shadow-subtle">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-success-text" />
            <h2 id="mark-paid-title" className="text-base font-bold text-text-primary">
              Record payment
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

        {/* Invoice Summary */}
        <div className="p-3 bg-surface-subtle border border-border rounded-btn mb-4 space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-text-secondary">Customer:</span>
            <span className="font-semibold text-text-primary">{customer?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Invoice:</span>
            <span className="font-mono text-text-primary">{invoice.number}</span>
          </div>
          <div className="flex justify-between pt-1 border-t border-border/50 text-sm">
            <span className="text-text-secondary font-medium">Pending balance:</span>
            <span className="font-bold text-danger-text tabular-nums">{formatINR(outstanding)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="pay-amount" className="text-xs font-semibold text-text-primary">
                Payment amount (₹) *
              </label>
              <button
                type="button"
                onClick={() => setPaymentAmount(outstanding)}
                className="text-xs text-primary font-medium hover:underline focus-ring"
              >
                Full ({formatINR(outstanding)})
              </button>
            </div>
            <input
              id="pay-amount"
              type="number"
              min="1"
              max={outstanding}
              step="1"
              value={paymentAmount}
              onChange={(e) => {
                setPaymentAmount(e.target.value === '' ? '' : Number(e.target.value));
                setError('');
              }}
              className="w-full text-base font-semibold px-3 py-2 bg-surface border border-border rounded-btn text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-info focus:ring-offset-2"
            />
            {error && <p className="text-xs text-danger-text mt-1">{error}</p>}
          </div>

          <div>
            <label htmlFor="pay-note" className="block text-xs font-semibold text-text-primary mb-1">
              Payment mode / reference note (optional)
            </label>
            <input
              id="pay-note"
              type="text"
              placeholder="e.g. Received via NEFT / Cheque #88120"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary rounded-btn hover:bg-surface-subtle transition-colors tap-target focus-ring"
            >
              Cancel
            </button>
            {/* Mint fill with dark ink text as requested by STEP 4 */}
            <button
              type="submit"
              className="px-5 py-2 text-sm font-bold text-text-on-brand bg-success hover:bg-success/90 rounded-btn shadow-xs transition-colors tap-target focus-ring"
            >
              Confirm payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
