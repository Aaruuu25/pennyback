import React, { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import {
  ArrowLeft,
  Phone,
  MapPin,
  MessageSquare,
  CalendarClock,
  StickyNote,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  Edit,
  Clock,
  Copy,
  Check,
} from 'lucide-react';
import {
  formatINR,
  formatDDMMM,
  formatFullDate,
  getOutstanding,
  getInvoiceStatus,
  calculateCustomerReliability,
} from '../lib/business-logic';
import { ReminderDraftModal } from '../components/reminders/ReminderDraftModal';
import { PromiseModal } from '../components/promises/PromiseModal';
import { AddNoteModal } from '../components/common/AddNoteModal';
import { MarkPaidModal } from '../components/invoices/MarkPaidModal';
import { Invoice } from '../types';
import { startOfDay } from 'date-fns';

export const CustomerDetailView: React.FC = () => {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();

  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const promises = useStore((s) => s.promises);
  const activities = useStore((s) => s.activities);
  const settings = useStore((s) => s.settings);
  const updateCustomer = useStore((s) => s.updateCustomer);
  const showToast = useStore((s) => s.showToast);
  const addActivity = useStore((s) => s.addActivity);
  const [statementCopied, setStatementCopied] = useState(false);

  const customer = customers.find((c) => c.id === customerId);

  // Modals state
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [reminderInvoices, setReminderInvoices] = useState<Invoice[]>([]);
  const [isPromiseOpen, setIsPromiseOpen] = useState(false);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [markPaidInvoice, setMarkPaidInvoice] = useState<Invoice | null>(null);

  // Edit customer modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(customer?.name || '');
  const [editCity, setEditCity] = useState(customer?.city || '');
  const [editPhone, setEditPhone] = useState(customer?.phone || '');
  const [editNotes, setEditNotes] = useState(customer?.notes || '');

  const today = startOfDay(new Date());

  const customerInvoices = useMemo(() => {
    return invoices
      .filter((inv) => inv.customerId === customerId)
      .sort((a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime());
  }, [invoices, customerId]);

  const customerPromises = useMemo(() => {
    return promises
      .filter((p) => p.customerId === customerId)
      .sort((a, b) => new Date(b.promisedDate).getTime() - new Date(a.promisedDate).getTime());
  }, [promises, customerId]);

  const customerTimeline = useMemo(() => {
    // Combine activities, promises, and notes into unified timeline
    const list = activities
      .filter((a) => a.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return list;
  }, [activities, customerId]);

  if (!customer) {
    return (
      <div className="p-8 text-center bg-surface border border-border rounded-card">
        <p className="text-base font-semibold text-text-primary">Customer not found</p>
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="mt-3 text-xs text-primary font-semibold hover:underline focus-ring"
        >
          Return to customers list
        </button>
      </div>
    );
  }

  const openInvoices = customerInvoices.filter((inv) => getOutstanding(inv) > 0);
  const overdueInvoices = openInvoices.filter((inv) => new Date(inv.dueDate) < today);
  const totalOutstanding = openInvoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);
  const totalOverdue = overdueInvoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);

  const reliability = calculateCustomerReliability(customer, invoices, promises, today);

  const handleOpenOverdueReminder = () => {
    if (overdueInvoices.length > 0) {
      setReminderInvoices(overdueInvoices);
    } else if (openInvoices.length > 0) {
      setReminderInvoices(openInvoices);
    }
    setIsReminderOpen(true);
  };

  const handleCopyBalanceStatement = async () => {
    if (openInvoices.length === 0) return;

    const lines = openInvoices.map((inv) => {
      const bal = formatINR(getOutstanding(inv));
      const dueStr = formatDDMMM(inv.dueDate);
      const status = getInvoiceStatus(inv, today);
      const statusNote = status === 'overdue' ? ' (Overdue)' : status === 'due_today' ? ' (Due Today)' : '';
      return `• Bill #${inv.number}: ${bal} — Due ${dueStr}${statusNote}`;
    });

    let text = `Namaste ${customer.name} ji,\nHere is your pending balance summary from ${settings.businessName}:\n\n${lines.join('\n')}\n\n*Total Pending: ${formatINR(totalOutstanding)}*`;

    if (settings.paymentDetails && settings.paymentDetails.trim()) {
      text += `\n\nPayment Details (UPI / Bank):\n${settings.paymentDetails.trim()}`;
    }

    try {
      await navigator.clipboard.writeText(text);
      setStatementCopied(true);
      showToast('Full balance statement copied for WhatsApp');
      addActivity(customer.id, `Copied full balance statement (${formatINR(totalOutstanding)})`, 'reminder');
      setTimeout(() => setStatementCopied(false), 2500);
    } catch {
      showToast('Could not copy automatically. Use Draft reminder instead.');
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCustomer(customer.id, {
      name: editName.trim(),
      city: editCity.trim(),
      phone: editPhone.trim() || undefined,
      notes: editNotes.trim() || undefined,
    });
    setIsEditModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors mb-2 focus-ring"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to customers</span>
        </Link>
      </div>

      {/* Customer Header Card */}
      <div className="bg-surface border border-border rounded-card p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-text-primary tracking-tight">
                {customer.name}
              </h1>
              {reliability.level === 'Risky' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-danger-soft text-danger-text border border-danger/25">
                  <AlertTriangle className="w-3.5 h-3.5 text-danger-text" />
                  <span>Risky</span>
                </span>
              ) : reliability.level === 'Watch' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-attention-soft text-attention-text border border-attention/30">
                  <Clock className="w-3.5 h-3.5 text-attention-text" />
                  <span>Watch</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-success-soft text-success-text border border-success/30">
                  <ShieldCheck className="w-3.5 h-3.5 text-success-text" />
                  <span>Reliable</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditName(customer.name);
                  setEditCity(customer.city);
                  setEditPhone(customer.phone || '');
                  setEditNotes(customer.notes || '');
                  setIsEditModalOpen(true);
                }}
                className="text-xs text-text-secondary hover:text-text-primary p-1 rounded hover:bg-surface-subtle focus-ring"
                title="Edit customer details"
              >
                <Edit className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs text-text-secondary mt-2 flex-wrap">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-text-secondary" />
                {customer.city}
              </span>
              {customer.phone && (
                <a
                  href={`tel:${customer.phone}`}
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-text-secondary" />
                  {customer.phone}
                </a>
              )}
              <span className="text-text-secondary/70">
                Customer since {formatDDMMM(customer.createdAt)}
              </span>
            </div>

            {customer.notes && (
              <p className="text-xs text-text-secondary mt-2 bg-surface-subtle p-2 rounded-btn border border-border/50 max-w-xl">
                {customer.notes}
              </p>
            )}

            {/* Reliability Reason Banner */}
            <p className="text-xs font-medium text-text-secondary mt-3">
              <strong className="text-text-primary">Reliability assessment:</strong> {reliability.reason}
            </p>
          </div>

          {/* Quick Actions & Financial Totals */}
          <div className="flex flex-col sm:items-end gap-3">
            <div className="flex items-center gap-4 text-right">
              <div>
                <span className="text-xs text-text-secondary block">Total outstanding</span>
                <span className="text-xl font-bold text-text-primary tabular-nums">
                  {formatINR(totalOutstanding)}
                </span>
              </div>
              {totalOverdue > 0 && (
                <div className="border-l border-border pl-4">
                  <span className="text-xs text-danger-text font-medium block">Overdue balance</span>
                  <span className="text-xl font-bold text-danger-text tabular-nums">
                    {formatINR(totalOverdue)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {openInvoices.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleOpenOverdueReminder}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs transition-colors tap-target focus-ring"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Draft combined reminder</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyBalanceStatement}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface text-text-primary hover:bg-surface-subtle border border-border text-xs font-medium rounded-btn transition-colors tap-target focus-ring"
                    title="Copy itemized list of all open bills for WhatsApp"
                  >
                    {statementCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-success-text" />
                        <span className="text-success-text font-semibold">Statement copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-primary" />
                        <span>Copy full balance</span>
                      </>
                    )}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setIsPromiseOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface text-text-primary hover:bg-surface-subtle border border-border text-xs font-medium rounded-btn transition-colors tap-target focus-ring"
              >
                <CalendarClock className="w-3.5 h-3.5 text-attention-text" />
                <span>Record promise</span>
              </button>

              <button
                type="button"
                onClick={() => setIsNoteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-subtle border border-border text-xs font-medium rounded-btn transition-colors tap-target focus-ring"
              >
                <StickyNote className="w-3.5 h-3.5" />
                <span>Add note</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Invoices & History Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoices Column (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-text-primary">
              Invoices ({customerInvoices.length})
            </h2>
            <span className="text-xs text-text-secondary">
              {openInvoices.length} open, {customerInvoices.length - openInvoices.length} paid
            </span>
          </div>

          <div className="bg-surface border border-border rounded-card overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-border text-text-secondary">
                  <tr>
                    <th className="p-3 font-semibold">Invoice</th>
                    <th className="p-3 font-semibold">Amount</th>
                    <th className="p-3 font-semibold">Due Date</th>
                    <th className="p-3 font-semibold">Status</th>
                    <th className="p-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {customerInvoices.map((inv) => {
                    const outstanding = getOutstanding(inv);
                    const status = getInvoiceStatus(inv, today);
                    return (
                      <tr key={inv.id} className="hover:bg-surface-subtle even:bg-surface-subtle/30 transition-colors">
                        <td className="p-3 font-mono font-medium text-text-primary">
                          #{inv.number}
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-text-primary tabular-nums">
                            {formatINR(outstanding)}
                          </span>
                          {inv.amountPaid > 0 && inv.amountPaid < inv.amount && (
                            <span className="block text-[10px] text-text-secondary">
                              Paid: {formatINR(inv.amountPaid)}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-text-secondary">{formatDDMMM(inv.dueDate)}</td>
                        <td className="p-3">
                          {status === 'paid' ? (
                            <span className="text-success-text font-semibold flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-success-text" /> Paid
                            </span>
                          ) : status === 'overdue' ? (
                            <span className="text-danger-text font-semibold flex items-center gap-1">
                              <AlertCircle className="w-3 h-3 text-danger-text" /> Overdue
                            </span>
                          ) : (
                            <span className="text-info-text font-medium flex items-center gap-1">
                              <Clock className="w-3 h-3 text-info-text" /> Due soon
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {outstanding > 0 && (
                              <button
                                type="button"
                                onClick={() => setMarkPaidInvoice(inv)}
                                className="text-xs text-success-text font-semibold hover:underline focus-ring"
                              >
                                Mark paid
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setReminderInvoices([inv]);
                                setIsReminderOpen(true);
                              }}
                              className="text-xs text-primary font-semibold hover:underline focus-ring"
                            >
                              Remind
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Promise History Table */}
          <div className="mt-6">
            <h3 className="text-sm font-bold text-text-primary mb-2">
              Payment Promises History ({customerPromises.length})
            </h3>
            {customerPromises.length > 0 ? (
              <div className="bg-surface border border-border rounded-card divide-y divide-border/60 shadow-2xs">
                {customerPromises.map((p) => (
                  <div key={p.id} className="p-3 text-xs flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-text-primary tabular-nums">
                          {formatINR(p.amount)}
                        </span>
                        <span className="text-text-secondary">•</span>
                        <span>Promised date: {formatFullDate(p.promisedDate)}</span>
                      </div>
                      {p.note && <p className="text-text-secondary mt-0.5">{p.note}</p>}
                    </div>

                    <span
                      className={`font-semibold px-2 py-0.5 rounded-full text-[11px] ${
                        p.outcome === 'missed'
                          ? 'bg-danger-soft text-danger-text border border-danger/25'
                          : p.outcome === 'kept'
                          ? 'bg-success-soft text-success-text border border-success/30'
                          : 'bg-attention-soft text-attention-text border border-attention/30'
                      }`}
                    >
                      {p.outcome}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-secondary bg-surface border border-border p-3 rounded-btn">
                No past promises recorded for this customer.
              </p>
            )}
          </div>
        </div>

        {/* Activity & Follow-up Timeline Column (1 col) */}
        <div>
          <h2 className="text-base font-bold text-text-primary mb-4">Activity Timeline</h2>
          <div className="bg-surface border border-border rounded-card p-4 shadow-2xs space-y-4">
            {customerTimeline.length > 0 ? (
              <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                {customerTimeline.map((act) => (
                  <div key={act.id} className="relative">
                    <div
                      className={`absolute -left-6 top-1 w-3 h-3 rounded-full border-2 border-surface ${
                        act.type === 'payment'
                          ? 'bg-success'
                          : act.type === 'promise'
                          ? 'bg-attention'
                          : act.type === 'reminder'
                          ? 'bg-primary'
                          : 'bg-info'
                      }`}
                    />
                    <div className="text-xs">
                      <span className="text-[10px] text-text-secondary block">
                        {formatDDMMM(act.createdAt)}
                      </span>
                      <p className="text-text-primary mt-0.5">{act.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-secondary text-center py-6">
                No activities logged yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <ReminderDraftModal
        isOpen={isReminderOpen}
        onClose={() => setIsReminderOpen(false)}
        invoices={reminderInvoices}
        customer={customer}
      />

      <PromiseModal
        isOpen={isPromiseOpen}
        onClose={() => setIsPromiseOpen(false)}
        customerId={customer.id}
      />

      <AddNoteModal
        isOpen={isNoteOpen}
        onClose={() => setIsNoteOpen(false)}
        customer={customer}
      />

      <MarkPaidModal
        isOpen={!!markPaidInvoice}
        onClose={() => setMarkPaidInvoice(null)}
        invoice={markPaidInvoice}
      />

      {/* Edit Customer Dialog */}
      {isEditModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsEditModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-border rounded-card w-full max-w-md p-6 shadow-subtle">
            <h2 className="text-base font-bold text-text-primary mb-3">Edit customer details</h2>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">Phone</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-border mt-4">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary rounded-btn focus-ring"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs focus-ring"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
