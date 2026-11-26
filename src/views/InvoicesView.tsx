import React, { useState, useMemo } from 'react';
import {
  Plus,
  Download,
  Upload,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  AlertTriangle,
  AlertCircle,
  ArrowUpDown,
} from 'lucide-react';
import { useStore, InvoiceFilterType } from '../store/useStore';
import { Invoice } from '../types';
import {
  formatINR,
  formatDDMMM,
  getOutstanding,
  getInvoiceStatus,
  getLatestPromiseForInvoice,
} from '../lib/business-logic';
import { exportInvoicesToCsv } from '../lib/csv-helpers';
import { InvoiceModal } from '../components/invoices/InvoiceModal';
import { MarkPaidModal } from '../components/invoices/MarkPaidModal';
import { CsvImportModal } from '../components/csv/CsvImportModal';
import { Link } from 'react-router-dom';
import { startOfDay, parseISO, differenceInCalendarDays } from 'date-fns';

export const InvoicesView: React.FC = () => {
  const invoices = useStore((s) => s.invoices);
  const customers = useStore((s) => s.customers);
  const promises = useStore((s) => s.promises);
  const deleteInvoice = useStore((s) => s.deleteInvoice);

  const filter = useStore((s) => s.invoiceFilter);
  const setFilter = useStore((s) => s.setInvoiceFilter);
  const selectedCustomerId = useStore((s) => s.selectedCustomerIdFilter);
  const setSelectedCustomerId = useStore((s) => s.setSelectedCustomerIdFilter);
  const searchQuery = useStore((s) => s.searchQuery);

  const [sortField, setSortField] = useState<'dueDate' | 'amount' | 'customer'>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [markPaidTarget, setMarkPaidTarget] = useState<Invoice | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);

  const today = startOfDay(new Date());

  // Filter and sort invoices
  const filteredInvoices = useMemo(() => {
    let result = invoices.filter((inv) => {
      const cust = customers.find((c) => c.id === inv.customerId);
      const outstanding = getOutstanding(inv);
      const status = getInvoiceStatus(inv, today);
      const latestPromise = getLatestPromiseForInvoice(inv, promises);

      // Customer filter
      if (selectedCustomerId && inv.customerId !== selectedCustomerId) {
        return false;
      }

      // Status/Category filter
      if (filter === 'unpaid' && outstanding <= 0) return false;
      if (filter === 'overdue' && status !== 'overdue') return false;
      if (filter === 'paid' && status !== 'paid') return false;
      if (filter === 'missed') {
        const isMissed = latestPromise?.outcome === 'missed';
        if (!isMissed) return false;
      }
      if (filter === 'due_this_week') {
        if (outstanding <= 0) return false;
        const due = startOfDay(parseISO(inv.dueDate));
        const diff = differenceInCalendarDays(due, today);
        if (diff < 0 || diff > 7) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const custName = cust?.name.toLowerCase() || '';
        const custCity = cust?.city.toLowerCase() || '';
        const invNum = inv.number.toLowerCase();
        if (!custName.includes(q) && !custCity.includes(q) && !invNum.includes(q)) {
          return false;
        }
      }

      return true;
    });

    // Sort
    result.sort((a, b) => {
      if (sortField === 'dueDate') {
        const diff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        return sortOrder === 'asc' ? diff : -diff;
      }
      if (sortField === 'amount') {
        const diff = getOutstanding(a) - getOutstanding(b);
        return sortOrder === 'asc' ? diff : -diff;
      }
      if (sortField === 'customer') {
        const nameA = customers.find((c) => c.id === a.customerId)?.name || '';
        const nameB = customers.find((c) => c.id === b.customerId)?.name || '';
        const diff = nameA.localeCompare(nameB);
        return sortOrder === 'asc' ? diff : -diff;
      }
      return 0;
    });

    return result;
  }, [invoices, customers, promises, filter, selectedCustomerId, searchQuery, sortField, sortOrder, today]);

  const handleSort = (field: 'dueDate' | 'amount' | 'customer') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getStatusBadge = (inv: Invoice) => {
    const status = getInvoiceStatus(inv, today);
    const latestPromise = getLatestPromiseForInvoice(inv, promises);

    if (latestPromise && latestPromise.outcome === 'missed') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-danger-soft text-danger-text border border-danger/25">
          <AlertCircle className="w-3 h-3 text-danger-text" />
          <span>Missed promise</span>
        </span>
      );
    }

    if (status === 'paid') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-success-soft text-success-text border border-success/30">
          <CheckCircle className="w-3 h-3 text-success-text" />
          <span>Paid</span>
        </span>
      );
    }
    if (status === 'overdue') {
      const daysOverdue = Math.max(0, differenceInCalendarDays(today, startOfDay(parseISO(inv.dueDate))));
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-danger-soft text-danger-text border border-danger/25">
          <AlertTriangle className="w-3 h-3 text-danger-text" />
          <span>{daysOverdue}d overdue</span>
        </span>
      );
    }
    if (status === 'due_today') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-attention-soft text-attention-text border border-attention/30">
          <Clock className="w-3 h-3 text-attention-text" />
          <span>Due today</span>
        </span>
      );
    }
    if (status === 'due_soon') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-info-soft text-info-text border border-info/25">
          <Clock className="w-3 h-3 text-info-text" />
          <span>Due soon</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface-subtle text-text-secondary border border-border">
        <span>Not due</span>
      </span>
    );
  };

  const tabCounts = useMemo(() => {
    let unpaid = 0;
    let overdue = 0;
    let missed = 0;
    let dueThisWeek = 0;
    let paid = 0;

    for (const inv of invoices) {
      const outstanding = getOutstanding(inv);
      const status = getInvoiceStatus(inv, today);
      const latestPromise = getLatestPromiseForInvoice(inv, promises);

      if (outstanding > 0) unpaid++;
      if (status === 'overdue') overdue++;
      if (latestPromise?.outcome === 'missed') missed++;
      if (status === 'paid') paid++;

      const due = startOfDay(parseISO(inv.dueDate));
      const diff = differenceInCalendarDays(due, today);
      if (outstanding > 0 && diff >= 0 && diff <= 7) dueThisWeek++;
    }

    return {
      all: invoices.length,
      unpaid,
      overdue,
      missed,
      due_this_week: dueThisWeek,
      paid,
    };
  }, [invoices, promises, today]);

  const filterTabs: { id: InvoiceFilterType; label: string; count: number }[] = [
    { id: 'unpaid', label: 'Unpaid', count: tabCounts.unpaid },
    { id: 'overdue', label: 'Overdue', count: tabCounts.overdue },
    { id: 'missed', label: 'Missed promises', count: tabCounts.missed },
    { id: 'due_this_week', label: 'Due this week', count: tabCounts.due_this_week },
    { id: 'paid', label: 'Paid', count: tabCounts.paid },
    { id: 'all', label: 'All bills', count: tabCounts.all },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Invoices</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage billings, record payments, and track credit due dates.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => exportInvoicesToCsv(filteredInvoices, customers)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface hover:bg-surface-subtle text-text-primary border border-border text-xs font-semibold rounded-btn transition-colors tap-target focus-ring"
            title="Export current view to CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCsvModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface hover:bg-surface-subtle text-text-primary border border-border text-xs font-semibold rounded-btn transition-colors tap-target focus-ring"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingInvoice(null);
              setIsNewModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs transition-colors tap-target focus-ring"
          >
            <Plus className="w-4 h-4" />
            <span>New invoice</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-surface border border-border rounded-card p-3 shadow-2xs space-y-3">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-btn whitespace-nowrap transition-colors tap-target focus-ring flex items-center gap-1.5 ${
                filter === tab.id
                  ? 'bg-primary text-text-on-primary shadow-xs'
                  : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
              }`}
            >
              <span>{tab.label}</span>
              <span className="opacity-80 font-mono text-[11px]">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Customer selector filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-border/60">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-xs text-text-secondary font-medium whitespace-nowrap">Filter customer:</span>
            <select
              value={selectedCustomerId || ''}
              onChange={(e) => setSelectedCustomerId(e.target.value || null)}
              className="text-xs px-2.5 py-1.5 bg-surface-subtle border border-border rounded-btn text-text-primary flex-1 max-w-xs focus:outline-none focus:border-primary"
            >
              <option value="">All customers ({customers.length})</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-text-secondary self-center">
            Showing <strong className="text-text-primary font-mono">{filteredInvoices.length}</strong> invoices
          </span>
        </div>
      </div>

      {/* Mobile Card List View (< md) */}
      <div className="md:hidden space-y-3">
        {filteredInvoices.length > 0 ? (
          filteredInvoices.map((inv) => {
            const cust = customers.find((c) => c.id === inv.customerId);
            const outstanding = getOutstanding(inv);
            const latestPromise = getLatestPromiseForInvoice(inv, promises);

            return (
              <div
                key={inv.id}
                className="bg-surface border border-border rounded-card p-4 shadow-2xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/customers/${cust?.id}`}
                      className="text-sm font-bold text-text-primary hover:text-primary transition-colors hover:underline"
                    >
                      {cust?.name || 'Unknown'}
                    </Link>
                    <p className="text-xs text-text-secondary font-mono">#{inv.number}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold text-text-primary tabular-nums">
                      {formatINR(outstanding)}
                    </p>
                    {inv.amountPaid > 0 && inv.amountPaid < inv.amount && (
                      <p className="text-[11px] text-text-secondary tabular-nums">
                        Paid: {formatINR(inv.amountPaid)} of {formatINR(inv.amount)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-text-secondary pt-1 border-t border-border/50">
                  <span>Due: {formatDDMMM(inv.dueDate)}</span>
                  <div>{getStatusBadge(inv)}</div>
                </div>

                {latestPromise && (
                  <div className="text-[11px] text-text-secondary bg-surface-subtle p-2 rounded-btn border border-border/60">
                    <span className="font-semibold text-text-primary">Promise: </span>
                    <span
                      className={
                        latestPromise.outcome === 'missed'
                          ? 'text-danger-text font-semibold'
                          : latestPromise.outcome === 'kept'
                          ? 'text-success-text font-semibold'
                          : 'text-attention-text font-semibold'
                      }
                    >
                      {formatINR(latestPromise.amount)} for {formatDDMMM(latestPromise.promisedDate)} ({latestPromise.outcome})
                    </span>
                  </div>
                )}

                {/* Mobile Card Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                  {outstanding > 0 && (
                    <button
                      type="button"
                      onClick={() => setMarkPaidTarget(inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-success-text bg-success-soft hover:bg-success/20 rounded-btn transition-colors tap-target focus-ring"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Mark paid</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingInvoice(inv);
                      setIsNewModalOpen(true);
                    }}
                    className="p-1.5 text-text-secondary hover:text-text-primary rounded-btn hover:bg-surface-subtle tap-target focus-ring"
                    title="Edit invoice"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteInvoice(inv.id)}
                    className="p-1.5 text-danger-text/80 hover:text-danger-text rounded-btn hover:bg-danger-soft tap-target focus-ring"
                    title="Delete invoice (with undo)"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-10 bg-surface border border-border rounded-card p-6">
            <p className="text-sm font-semibold text-text-primary">No invoices match this filter</p>
            <p className="text-xs text-text-secondary mt-1">Try switching to 'All' or clear your search.</p>
          </div>
        )}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block bg-surface border border-border rounded-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-border text-text-secondary select-none">
              <tr>
                <th
                  onClick={() => handleSort('customer')}
                  className="p-3 font-semibold cursor-pointer hover:text-text-primary transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>Customer</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3 font-semibold">Invoice no.</th>
                <th
                  onClick={() => handleSort('amount')}
                  className="p-3 font-semibold cursor-pointer hover:text-text-primary transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>Amount</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3 font-semibold">Invoice date</th>
                <th
                  onClick={() => handleSort('dueDate')}
                  className="p-3 font-semibold cursor-pointer hover:text-text-primary transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>Due date</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3 font-semibold">Promise date</th>
                <th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((inv) => {
                  const cust = customers.find((c) => c.id === inv.customerId);
                  const outstanding = getOutstanding(inv);
                  const latestPromise = getLatestPromiseForInvoice(inv, promises);

                  return (
                    <tr key={inv.id} className="hover:bg-surface-subtle even:bg-surface-subtle/30 transition-colors">
                      {/* Customer */}
                      <td className="p-3">
                        <Link
                          to={`/customers/${cust?.id}`}
                          className="font-bold text-text-primary hover:text-primary transition-colors hover:underline"
                        >
                          {cust?.name || 'Unknown'}
                        </Link>
                        <p className="text-[11px] text-text-secondary">{cust?.city}</p>
                      </td>

                      {/* Invoice No */}
                      <td className="p-3 font-mono font-medium text-text-primary">
                        #{inv.number}
                      </td>

                      {/* Amount */}
                      <td className="p-3">
                        <div className="font-bold text-text-primary tabular-nums">
                          {formatINR(outstanding)}
                        </div>
                        {inv.amountPaid > 0 && inv.amountPaid < inv.amount && (
                          <div className="text-[10px] text-text-secondary tabular-nums">
                            Paid: {formatINR(inv.amountPaid)}
                          </div>
                        )}
                      </td>

                      {/* Invoice Date */}
                      <td className="p-3 text-text-secondary">
                        {formatDDMMM(inv.invoiceDate)}
                      </td>

                      {/* Due Date */}
                      <td className="p-3 font-medium text-text-primary">
                        {formatDDMMM(inv.dueDate)}
                      </td>

                      {/* Promise Date */}
                      <td className="p-3">
                        {latestPromise ? (
                          <span
                            className={
                              latestPromise.outcome === 'missed'
                                ? 'text-danger-text font-semibold'
                                : latestPromise.outcome === 'kept'
                                ? 'text-success-text font-semibold'
                                : 'text-attention-text font-semibold'
                            }
                          >
                            {formatDDMMM(latestPromise.promisedDate)} ({latestPromise.outcome})
                          </span>
                        ) : (
                          <span className="text-text-secondary">—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="p-3">{getStatusBadge(inv)}</td>

                      {/* Actions */}
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {outstanding > 0 && (
                            <button
                              type="button"
                              onClick={() => setMarkPaidTarget(inv)}
                              className="px-2 py-1 text-xs font-semibold text-success-text bg-success-soft hover:bg-success/20 rounded-btn transition-colors focus-ring"
                              title="Record payment"
                            >
                              Mark paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInvoice(inv);
                              setIsNewModalOpen(true);
                            }}
                            className="p-1.5 text-text-secondary hover:text-text-primary rounded-btn hover:bg-surface-subtle transition-colors focus-ring"
                            title="Edit invoice"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteInvoice(inv.id)}
                            className="p-1.5 text-danger-text/80 hover:text-danger-text rounded-btn hover:bg-danger-soft transition-colors focus-ring"
                            title="Delete invoice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-text-secondary">
                    <p className="text-sm font-semibold text-text-primary">No invoices found</p>
                    <p className="text-xs mt-1">Adjust your filters or add a new invoice.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <InvoiceModal
        isOpen={isNewModalOpen}
        onClose={() => {
          setIsNewModalOpen(false);
          setEditingInvoice(null);
        }}
        invoiceToEdit={editingInvoice}
      />

      <MarkPaidModal
        isOpen={!!markPaidTarget}
        onClose={() => setMarkPaidTarget(null)}
        invoice={markPaidTarget}
      />

      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
      />
    </div>
  );
};
