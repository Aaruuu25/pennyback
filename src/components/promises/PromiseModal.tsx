import React, { useState, useEffect } from 'react';
import { X, CalendarClock } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Invoice } from '../../types';
import { format, addDays } from 'date-fns';
import { getOutstanding } from '../../lib/business-logic';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  invoice?: Invoice | null;
  customerId?: string | null;
}

export const PromiseModal: React.FC<Props> = ({ isOpen, onClose, invoice, customerId }) => {
  const recordPromise = useStore((s) => s.recordPromise);
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);

  const [targetCustomerId, setTargetCustomerId] = useState('');
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [amount, setAmount] = useState<number | ''>('');
  const [promisedDate, setPromisedDate] = useState(format(addDays(new Date(), 2), 'yyyy-MM-dd'));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (invoice) {
      setTargetCustomerId(invoice.customerId);
      setSelectedInvoiceIds([invoice.id]);
      setAmount(getOutstanding(invoice));
    } else if (customerId) {
      setTargetCustomerId(customerId);
      const custInvoices = invoices.filter((inv) => inv.customerId === customerId && getOutstanding(inv) > 0);
      const totalOutstanding = custInvoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);
      setSelectedInvoiceIds(custInvoices.map((inv) => inv.id));
      setAmount(totalOutstanding);
    } else {
      const firstCust = customers[0];
      if (firstCust) {
        setTargetCustomerId(firstCust.id);
        const custInvoices = invoices.filter((inv) => inv.customerId === firstCust.id && getOutstanding(inv) > 0);
        setSelectedInvoiceIds(custInvoices.map((inv) => inv.id));
        setAmount(custInvoices.reduce((sum, inv) => sum + getOutstanding(inv), 0));
      }
    }
    setPromisedDate(format(addDays(new Date(), 2), 'yyyy-MM-dd'));
    setNote('');
    setError('');
  }, [invoice, customerId, isOpen, customers, invoices]);

  if (!isOpen) return null;

  const customer = customers.find((c) => c.id === targetCustomerId);

  const handleQuickDate = (days: number) => {
    setPromisedDate(format(addDays(new Date(), days), 'yyyy-MM-dd'));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetCustomerId) {
      setError('Please select a customer');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Please enter a valid promised amount');
      return;
    }
    if (!promisedDate) {
      setError('Please choose a promised date');
      return;
    }

    recordPromise({
      customerId: targetCustomerId,
      invoiceIds: selectedInvoiceIds,
      amount: numAmount,
      promisedDate,
      note: note.trim() || undefined,
    });

    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promise-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-surface border border-border rounded-card w-full max-w-md p-6 shadow-subtle">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-attention-text" />
            <h2 id="promise-modal-title" className="text-base font-bold text-text-primary">
              Record payment promise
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

        {customer && (
          <div className="p-3 bg-surface-subtle border border-border rounded-btn mb-4 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-text-secondary">Customer:</span>
              <span className="font-semibold text-text-primary">{customer.name}</span>
            </div>
            {invoice && (
              <div className="flex justify-between items-center mt-1">
                <span className="text-text-secondary">Invoice:</span>
                <span className="font-mono text-text-primary">{invoice.number}</span>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="promise-amount" className="block text-xs font-semibold text-text-primary mb-1">
              Promised amount (₹) *
            </label>
            <input
              id="promise-amount"
              type="number"
              min="1"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value === '' ? '' : Number(e.target.value));
                setError('');
              }}
              className="w-full text-base font-semibold px-3 py-2 bg-surface border border-border rounded-btn text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-info focus:ring-offset-2"
            />
          </div>

          <div>
            <label htmlFor="promise-date" className="block text-xs font-semibold text-text-primary mb-1">
              Promised payment date *
            </label>
            <input
              id="promise-date"
              type="date"
              value={promisedDate}
              onChange={(e) => setPromisedDate(e.target.value)}
              className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-info focus:ring-offset-2 mb-2"
            />
            {/* Quick buttons */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-text-secondary">Quick set:</span>
              <button
                type="button"
                onClick={() => handleQuickDate(1)}
                className="text-xs px-2.5 py-1 bg-surface-subtle hover:bg-border/60 text-text-primary rounded-btn border border-border/70 focus-ring"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => handleQuickDate(3)}
                className="text-xs px-2.5 py-1 bg-surface-subtle hover:bg-border/60 text-text-primary rounded-btn border border-border/70 focus-ring"
              >
                In 3 days
              </button>
              <button
                type="button"
                onClick={() => handleQuickDate(7)}
                className="text-xs px-2.5 py-1 bg-surface-subtle hover:bg-border/60 text-text-primary rounded-btn border border-border/70 focus-ring"
              >
                Next week
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="promise-note" className="block text-xs font-semibold text-text-primary mb-1">
              Conversation note (optional)
            </label>
            <textarea
              id="promise-note"
              rows={2}
              placeholder="e.g. Spoke to owner, promised RTGS after afternoon collections"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
            />
          </div>

          {error && <p className="text-xs text-danger-text">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary rounded-btn hover:bg-surface-subtle transition-colors tap-target focus-ring"
            >
              Cancel
            </button>
            {/* Yellow fill with dark ink text as requested by STEP 4 */}
            <button
              type="submit"
              className="px-5 py-2 text-sm font-bold text-text-on-brand bg-attention hover:bg-attention/90 rounded-btn shadow-xs transition-colors tap-target focus-ring"
            >
              Save promise
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
