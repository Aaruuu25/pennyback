import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { CustomerReliability } from '../types';
import {
  formatINR,
  getOutstanding,
  calculateCustomerReliability,
  formatDDMMM,
} from '../lib/business-logic';
import { AlertTriangle, ShieldCheck, Clock, Plus, Phone, MapPin, ChevronRight } from 'lucide-react';
import { startOfDay } from 'date-fns';

export const CustomersView: React.FC = () => {
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const promises = useStore((s) => s.promises);
  const activities = useStore((s) => s.activities);
  const addCustomer = useStore((s) => s.addCustomer);
  const searchQuery = useStore((s) => s.searchQuery);

  const [filterReliability, setFilterReliability] = useState<'all' | 'Reliable' | 'Watch' | 'Risky'>('all');
  const [isNewCustModalOpen, setIsNewCustModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const today = startOfDay(new Date());

  const customerStats = useMemo(() => {
    return customers.map((c) => {
      const custInvoices = invoices.filter((inv) => inv.customerId === c.id);
      const openInvoices = custInvoices.filter((inv) => getOutstanding(inv) > 0);
      const totalOutstanding = openInvoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);

      // Overdue amount
      const overdueAmount = openInvoices
        .filter((inv) => new Date(inv.dueDate) < today)
        .reduce((sum, inv) => sum + getOutstanding(inv), 0);

      // Reliability
      const reliability = calculateCustomerReliability(c, invoices, promises, today);

      // Last contact date from activities
      const custActivities = activities.filter((a) => a.customerId === c.id);
      const lastActivity = custActivities.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )[0];

      return {
        customer: c,
        openInvoiceCount: openInvoices.length,
        totalOutstanding,
        overdueAmount,
        reliability,
        lastContactDate: lastActivity?.createdAt,
      };
    });
  }, [customers, invoices, promises, activities, today]);

  const filtered = useMemo(() => {
    return customerStats.filter((item) => {
      if (filterReliability !== 'all' && item.reliability.level !== filterReliability) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = item.customer.name.toLowerCase().includes(q);
        const cityMatch = item.customer.city.toLowerCase().includes(q);
        if (!nameMatch && !cityMatch) return false;
      }
      return true;
    });
  }, [customerStats, filterReliability, searchQuery]);

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCity.trim()) return;

    addCustomer({
      name: newName.trim(),
      city: newCity.trim(),
      phone: newPhone.trim() || undefined,
      notes: newNotes.trim() || undefined,
    });

    setNewName('');
    setNewCity('');
    setNewPhone('');
    setNewNotes('');
    setIsNewCustModalOpen(false);
  };

  const getReliabilityBadge = (rel: CustomerReliability) => {
    if (rel.level === 'Risky') {
      return (
        <span
          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-danger-soft text-danger-text border border-danger/25 cursor-help"
          title={rel.reason}
        >
          <AlertTriangle className="w-3 h-3 text-danger-text" />
          <span>Risky</span>
        </span>
      );
    }
    if (rel.level === 'Watch') {
      return (
        <span
          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-attention-soft text-attention-text border border-attention/30 cursor-help"
          title={rel.reason}
        >
          <Clock className="w-3 h-3 text-attention-text" />
          <span>Watch</span>
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-success-soft text-success-text border border-success/30 cursor-help"
        title={rel.reason}
      >
        <ShieldCheck className="w-3 h-3 text-success-text" />
        <span>Reliable</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Customers</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            Credit track record, payment reliability, and contact history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewCustModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs transition-colors tap-target self-start sm:self-auto focus-ring"
        >
          <Plus className="w-4 h-4" />
          <span>Add customer</span>
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs text-text-secondary font-medium mr-1">Filter by reliability:</span>
        {(['all', 'Reliable', 'Watch', 'Risky'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setFilterReliability(r)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-btn capitalize transition-colors tap-target focus-ring ${
              filterReliability === r
                ? 'bg-primary text-text-on-primary shadow-xs'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Customer List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map(({ customer, openInvoiceCount, totalOutstanding, overdueAmount, reliability, lastContactDate }) => (
          <Link
            key={customer.id}
            to={`/customers/${customer.id}`}
            className="block bg-surface border border-border rounded-card p-4 hover:border-primary/50 transition-all shadow-2xs group focus-ring"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <h2 className="text-base font-bold text-text-primary group-hover:text-primary transition-colors">
                  {customer.name}
                </h2>
                <div className="flex items-center gap-2 text-xs text-text-secondary mt-0.5">
                  <span className="flex items-center gap-0.5">
                    <MapPin className="w-3 h-3" />
                    {customer.city}
                  </span>
                  {customer.phone && (
                    <span className="flex items-center gap-0.5">
                      <Phone className="w-3 h-3" />
                      {customer.phone}
                    </span>
                  )}
                </div>
              </div>

              <div>{getReliabilityBadge(reliability)}</div>
            </div>

            {/* Financial Numbers */}
            <div className="grid grid-cols-2 gap-2 my-3 p-2.5 bg-surface-subtle border border-border/60 rounded-btn text-xs">
              <div>
                <span className="text-[11px] text-text-secondary block">Outstanding</span>
                <span className="font-bold text-text-primary tabular-nums">
                  {formatINR(totalOutstanding)}
                </span>
                <span className="text-[10px] text-text-secondary block">
                  {openInvoiceCount} open {openInvoiceCount === 1 ? 'bill' : 'bills'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-text-secondary block">Overdue</span>
                <span
                  className={`font-bold tabular-nums ${
                    overdueAmount > 0 ? 'text-danger-text' : 'text-text-secondary'
                  }`}
                >
                  {formatINR(overdueAmount)}
                </span>
              </div>
            </div>

            {/* Reason Banner on card */}
            <div className="text-[11px] text-text-secondary line-clamp-1 flex items-center justify-between">
              <span>{reliability.reason}</span>
              <ChevronRight className="w-4 h-4 text-text-secondary group-hover:text-primary group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </div>

            {lastContactDate && (
              <p className="text-[10px] text-text-secondary/80 mt-1 border-t border-border/40 pt-1">
                Last activity: {formatDDMMM(lastContactDate)}
              </p>
            )}
          </Link>
        ))}
      </div>

      {/* Add Customer Modal */}
      {isNewCustModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsNewCustModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-border rounded-card w-full max-w-md p-6 shadow-subtle">
            <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
              <h2 className="text-base font-bold text-text-primary">Add new customer</h2>
              <button
                type="button"
                onClick={() => setIsNewCustModalOpen(false)}
                className="text-text-secondary hover:text-text-primary p-1 rounded-btn focus-ring"
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  Business name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Goyal Electricals"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">
                    City / Market *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pune"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">
                    Phone (WhatsApp)
                  </label>
                  <input
                    type="tel"
                    placeholder="10 digits"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Payment habits, credit terms, trade references..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border mt-4">
                <button
                  type="button"
                  onClick={() => setIsNewCustModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary rounded-btn focus-ring"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs focus-ring"
                >
                  Save customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
