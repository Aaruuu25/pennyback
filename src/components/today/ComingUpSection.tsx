import React, { useState } from 'react';
import { ChevronDown, ChevronRight, CalendarDays, MessageSquare } from 'lucide-react';
import { Invoice, Customer } from '../../types';
import { formatINR, formatDDMMM, getOutstanding } from '../../lib/business-logic';
import { Link } from 'react-router-dom';

interface Props {
  invoices: Invoice[];
  customers: Customer[];
  onDraftReminder: (inv: Invoice, customer: Customer) => void;
}

export const ComingUpSection: React.FC<Props> = ({ invoices, customers, onDraftReminder }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (invoices.length === 0) return null;

  const totalAmount = invoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);

  return (
    <section aria-label="Upcoming invoices this week" className="mt-8 border border-border rounded-card bg-surface overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-surface-subtle transition-colors tap-target focus-ring"
      >
        <div className="flex items-center gap-2.5">
          <CalendarDays className="w-4 h-4 text-info-text" />
          <span className="text-sm font-bold text-text-primary">
            Coming up this week ({invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'})
          </span>
          <span className="text-xs font-semibold text-text-secondary bg-surface-subtle border border-border px-2 py-0.5 rounded-full tabular-nums">
            {formatINR(totalAmount)}
          </span>
        </div>
        <div className="text-text-secondary">
          {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-4 pt-0 divide-y divide-border/60 animate-in fade-in">
          {invoices.map((inv) => {
            const customer = customers.find((c) => c.id === inv.customerId);
            const outstanding = getOutstanding(inv);
            return (
              <div key={inv.id} className="py-3 flex items-center justify-between gap-3 first:pt-1">
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/customers/${customer?.id}`}
                      className="text-sm font-semibold text-text-primary hover:text-primary transition-colors hover:underline"
                    >
                      {customer?.name || 'Unknown customer'}
                    </Link>
                    <span className="text-xs text-text-secondary font-mono">#{inv.number}</span>
                  </div>
                  <p className="text-xs text-info-text font-medium mt-0.5">
                    Due on {formatDDMMM(inv.dueDate)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-text-primary tabular-nums">
                    {formatINR(outstanding)}
                  </span>
                  {customer && (
                    <button
                      type="button"
                      onClick={() => onDraftReminder(inv, customer)}
                      className="text-xs text-primary font-semibold hover:bg-primary-soft p-1.5 rounded-btn flex items-center gap-1 tap-target focus-ring"
                      title="Send early reminder"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Gentle reminder</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
