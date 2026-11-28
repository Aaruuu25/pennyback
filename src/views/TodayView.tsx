import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { SummaryStrip } from '../components/today/SummaryStrip';
import { FollowUpCard } from '../components/today/FollowUpCard';
import { ComingUpSection } from '../components/today/ComingUpSection';
import { DoneProgressIndicator } from '../components/today/DoneProgressIndicator';
import { ReminderDraftModal } from '../components/reminders/ReminderDraftModal';
import { PromiseModal } from '../components/promises/PromiseModal';
import { MarkPaidModal } from '../components/invoices/MarkPaidModal';
import { AddNoteModal } from '../components/common/AddNoteModal';
import { calculatePriorityScore, getOutstanding, formatINR } from '../lib/business-logic';
import { getUiLabels } from '../lib/i18n';
import { PriorityItem, Invoice, Customer } from '../types';
import {
  ArrowRight,
  ShieldCheck,
  X,
  HelpCircle,
  AlertCircle,
  CalendarClock,
  Clock,
  CheckCircle,
  Phone,
  PhoneOff,
  Users,
  FileText,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { startOfDay, parseISO, differenceInCalendarDays } from 'date-fns';

type QueueFilterType = 'all' | 'missed' | 'today' | 'overdue' | 'handled';

export const TodayView: React.FC = () => {
  const invoices = useStore((s) => s.invoices);
  const customers = useStore((s) => s.customers);
  const promises = useStore((s) => s.promises);
  const searchQuery = useStore((s) => s.searchQuery);
  const doneTodayIds = useStore((s) => s.doneTodayIds);
  const toggleDoneToday = useStore((s) => s.toggleDoneToday);
  const addActivity = useStore((s) => s.addActivity);
  const showToast = useStore((s) => s.showToast);
  const uiLanguage = useStore((s) => s.settings.uiLanguage);
  const t = getUiLabels(uiLanguage);

  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [queueFilter, setQueueFilter] = useState<QueueFilterType>('all');
  const [groupByCustomer, setGroupByCustomer] = useState<boolean>(false);
  const [postCallTarget, setPostCallTarget] = useState<PriorityItem | null>(null);
  const [showHelper, setShowHelper] = useState(() => {
    return localStorage.getItem('collectiq_helper_closed') !== 'true';
  });

  const dismissHelper = () => {
    setShowHelper(false);
    localStorage.setItem('collectiq_helper_closed', 'true');
  };

  // Active modal targets
  const [reminderTarget, setReminderTarget] = useState<{
    invoices: Invoice[];
    customer: Customer;
    promise?: any;
  } | null>(null);

  const [promiseTarget, setPromiseTarget] = useState<{
    invoice?: Invoice;
    customerId?: string;
  } | null>(null);

  const [markPaidTarget, setMarkPaidTarget] = useState<Invoice | null>(null);
  const [noteTarget, setNoteTarget] = useState<{
    customer: Customer;
    invoiceId?: string;
  } | null>(null);

  const today = startOfDay(new Date());

  // Rank priority follow-up items
  const allFollowUpQueue: PriorityItem[] = useMemo(() => {
    const queue: PriorityItem[] = [];

    for (const inv of invoices) {
      if (getOutstanding(inv) <= 0) continue;
      const cust = customers.find((c) => c.id === inv.customerId);
      if (!cust) continue;

      const scored = calculatePriorityScore(inv, cust, promises, today);
      if (scored) {
        queue.push(scored);
      }
    }

    // Sort by priority score descending
    queue.sort((a, b) => b.score - a.score);

    // Apply global search filter if active
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return queue.filter(
        (item) =>
          item.customer.name.toLowerCase().includes(q) ||
          item.customer.city.toLowerCase().includes(q) ||
          item.invoice.number.toLowerCase().includes(q) ||
          item.primaryReason.toLowerCase().includes(q)
      );
    }

    return queue;
  }, [invoices, customers, promises, searchQuery, today]);

  // Count items by category for filter tabs
  const missedCount = useMemo(() => {
    return allFollowUpQueue.filter((item) => item.associatedPromise?.outcome === 'missed').length;
  }, [allFollowUpQueue]);

  const promisedTodayCount = useMemo(() => {
    return allFollowUpQueue.filter((item) => item.primaryReason.includes('Promised to pay today')).length;
  }, [allFollowUpQueue]);

  const overdueCount = useMemo(() => {
    return allFollowUpQueue.filter(
      (item) => item.daysOverdue > 0 && item.associatedPromise?.outcome !== 'missed'
    ).length;
  }, [allFollowUpQueue]);

  const doneCount = useMemo(() => {
    return allFollowUpQueue.filter((item) => doneTodayIds.includes(item.invoice.id)).length;
  }, [allFollowUpQueue, doneTodayIds]);

  // Filtered queue based on active tab
  const followUpQueue = useMemo(() => {
    if (queueFilter === 'missed') {
      return allFollowUpQueue.filter((item) => item.associatedPromise?.outcome === 'missed');
    }
    if (queueFilter === 'today') {
      return allFollowUpQueue.filter((item) => item.primaryReason.includes('Promised to pay today'));
    }
    if (queueFilter === 'overdue') {
      return allFollowUpQueue.filter(
        (item) => item.daysOverdue > 0 && item.associatedPromise?.outcome !== 'missed'
      );
    }
    if (queueFilter === 'handled') {
      return allFollowUpQueue.filter((item) => doneTodayIds.includes(item.invoice.id));
    }
    return allFollowUpQueue;
  }, [allFollowUpQueue, queueFilter, doneTodayIds]);

  // Group by Customer if user enabled Party-wise toggle
  const displayedQueue = useMemo(() => {
    if (!groupByCustomer) {
      return followUpQueue.map((item) => ({
        item,
        groupedInvoices: [item.invoice],
        groupedTotal: item.outstandingAmount,
      }));
    }

    const byCustomer = new Map<
      string,
      { item: PriorityItem; groupedInvoices: Invoice[]; groupedTotal: number }
    >();

    for (const item of followUpQueue) {
      const existing = byCustomer.get(item.customer.id);
      if (!existing) {
        byCustomer.set(item.customer.id, {
          item,
          groupedInvoices: [item.invoice],
          groupedTotal: item.outstandingAmount,
        });
      } else {
        existing.groupedInvoices.push(item.invoice);
        existing.groupedTotal += item.outstandingAmount;
      }
    }

    return Array.from(byCustomer.values());
  }, [followUpQueue, groupByCustomer]);

  // Invoices coming up this week (due in next 1 to 7 days, unpaid)
  const comingUpInvoices: Invoice[] = useMemo(() => {
    return invoices.filter((inv) => {
      if (getOutstanding(inv) <= 0) return false;
      const due = startOfDay(parseISO(inv.dueDate));
      const diff = differenceInCalendarDays(due, today);
      return diff > 0 && diff <= 7;
    });
  }, [invoices, today]);

  // Keyboard shortcut 'r' to draft reminder for the focused card
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && followUpQueue.length > 0) {
        e.preventDefault();
        const currentItem = followUpQueue[focusedIndex] || followUpQueue[0];
        if (currentItem) {
          setReminderTarget({
            invoices: [currentItem.invoice],
            customer: currentItem.customer,
            promise: currentItem.associatedPromise,
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [followUpQueue, focusedIndex]);

  return (
    <div className="space-y-6">
      {/* Friendly Guide Banner for First-Time or Non-Technical Users */}
      {showHelper && (
        <div className="relative overflow-hidden p-4 rounded-card bg-gradient-to-r from-primary-soft via-surface to-info-soft/50 border border-primary/25 text-text-primary flex items-start justify-between gap-3 shadow-card">
          <div className="flex items-start gap-3">
            {/* Custom SVG Quick-Guide Graphic */}
            <div className="hidden sm:flex flex-shrink-0 w-11 h-11 rounded-card bg-surface border border-primary/20 items-center justify-center shadow-2xs">
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="14" cy="14" r="11" fill="#2563EB" fillOpacity="0.14" />
                <path d="M9.5 14.5L12.5 17.5L19 10.5" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="22" cy="6" r="2.5" fill="#2DD4BF" />
              </svg>
            </div>
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-text-primary flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-primary sm:hidden flex-shrink-0" />
                <span>How PennyBack works in 2 minutes:</span>
              </p>
              <p className="text-text-secondary mt-0.5 leading-relaxed">
                We put the most urgent customers at the top of the list so you never have to think twice.
                1. Tap <strong>WhatsApp / Reminder</strong> or <strong>Call</strong> to reach them.
                2. Tap <strong>Got payment</strong> when money arrives, or <strong>Promised a date</strong> if they ask for time.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissHelper}
            className="p-1 text-text-secondary hover:text-text-primary rounded-btn transition-colors"
            title="Dismiss guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Title & Daily Progress Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display text-text-primary tracking-tight">{t.todayTitle}</h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            {t.todaySubtitle}
          </p>
        </div>

        {allFollowUpQueue.length > 0 && (
          <DoneProgressIndicator completed={doneCount} total={allFollowUpQueue.length} />
        )}
      </div>

      {/* Top 4 Summary Figures */}
      <SummaryStrip />

      {/* Today's Follow-Ups Section */}
      <section aria-label="Today's follow-up queue" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-text-primary">{t.todayFollowUps}</h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary-soft text-primary">
              {displayedQueue.length} {groupByCustomer ? 'parties' : displayedQueue.length === 1 ? 'bill' : 'bills'}
            </span>
          </div>

          {/* By Bill vs By Customer View Switch */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div
              className="inline-flex rounded-btn border border-border p-0.5 bg-surface shadow-2xs text-xs"
              role="group"
              aria-label="Group follow-ups"
            >
              <button
                type="button"
                onClick={() => setGroupByCustomer(false)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-btn font-semibold transition-colors ${
                  !groupByCustomer
                    ? 'bg-primary text-text-on-primary shadow-2xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{t.viewByBill}</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupByCustomer(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-btn font-semibold transition-colors ${
                  groupByCustomer
                    ? 'bg-primary text-text-on-primary shadow-2xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t.viewByCustomer}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Queue Filter Pills (Friendly Tabs) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => setQueueFilter('all')}
            className={`px-3 py-1.5 rounded-btn font-semibold transition-colors flex items-center gap-1.5 tap-target focus-ring ${
              queueFilter === 'all'
                ? 'bg-primary text-text-on-primary shadow-xs'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary hover:bg-surface-subtle'
            }`}
          >
            <span>{t.filterAll}</span>
            <span className="opacity-80">({allFollowUpQueue.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setQueueFilter('missed')}
            className={`px-3 py-1.5 rounded-btn font-semibold transition-colors flex items-center gap-1.5 tap-target focus-ring ${
              queueFilter === 'missed'
                ? 'bg-danger text-text-on-brand shadow-xs'
                : 'bg-surface border border-border text-danger-text hover:bg-danger-soft/40'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{t.filterMissed}</span>
            <span>({missedCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setQueueFilter('today')}
            className={`px-3 py-1.5 rounded-btn font-semibold transition-colors flex items-center gap-1.5 tap-target focus-ring ${
              queueFilter === 'today'
                ? 'bg-attention text-text-on-brand shadow-xs'
                : 'bg-surface border border-border text-attention-text hover:bg-attention-soft/40'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>{t.filterToday}</span>
            <span>({promisedTodayCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setQueueFilter('overdue')}
            className={`px-3 py-1.5 rounded-btn font-semibold transition-colors flex items-center gap-1.5 tap-target focus-ring ${
              queueFilter === 'overdue'
                ? 'bg-primary text-text-on-primary shadow-xs'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary hover:bg-surface-subtle'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{t.filterOverdue}</span>
            <span>({overdueCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setQueueFilter('handled')}
            className={`px-3 py-1.5 rounded-btn font-semibold transition-colors flex items-center gap-1.5 tap-target focus-ring ${
              queueFilter === 'handled'
                ? 'bg-success text-text-on-brand shadow-xs'
                : 'bg-surface border border-border text-success-text hover:bg-success-soft/40'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{t.filterHandled}</span>
            <span>({doneCount})</span>
          </button>
        </div>

        {/* Action cards list */}
        {displayedQueue.length > 0 ? (
          <div className="space-y-3 pt-1">
            {displayedQueue.map(({ item, groupedInvoices, groupedTotal }, index) => (
              <div
                key={groupByCustomer ? item.customer.id : item.invoice.id}
                style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
                className="animate-glide-in"
              >
                <FollowUpCard
                  item={item}
                  groupedCount={groupedInvoices.length}
                  groupedTotalAmount={groupedTotal}
                  isFocused={focusedIndex === index}
                  onFocus={() => setFocusedIndex(index)}
                  onCallStarted={() => setPostCallTarget(item)}
                  onDraftReminder={() =>
                    setReminderTarget({
                      invoices: groupedInvoices,
                      customer: item.customer,
                      promise: groupedInvoices.length === 1 ? item.associatedPromise : undefined,
                    })
                  }
                  onRecordPromise={() =>
                    setPromiseTarget({
                      invoice: item.invoice,
                      customerId: item.customer.id,
                    })
                  }
                  onMarkPaid={() => setMarkPaidTarget(item.invoice)}
                  onAddNote={() =>
                    setNoteTarget({
                      customer: item.customer,
                      invoiceId: item.invoice.id,
                    })
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          /* Empty State for filtered or empty queue */
          <div className="text-center py-12 px-6 bg-surface border border-border rounded-card shadow-card">
            <div className="relative w-20 h-20 mx-auto mb-4 flex items-center justify-center">
              <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="40" cy="40" r="36" fill="#2DD4BF" fillOpacity="0.14" />
                <circle cx="40" cy="40" r="26" fill="#2563EB" fillOpacity="0.14" />
                <circle cx="64" cy="18" r="4" fill="#F59E0B" />
                <circle cx="16" cy="24" r="3" fill="#2563EB" />
                <circle cx="62" cy="60" r="2.5" fill="#2DD4BF" />
              </svg>
              <ShieldCheck className="w-8 h-8 text-success-text absolute" />
            </div>
            <h3 className="text-base font-bold text-text-primary">
              {queueFilter === 'missed'
                ? 'No broken promises right now!'
                : queueFilter === 'today'
                ? 'No promises scheduled for today.'
                : queueFilter === 'handled'
                ? 'No follow-ups marked handled yet today.'
                : 'All clear! No urgent follow-ups right now.'}
            </h3>
            <p className="text-sm text-text-secondary max-w-md mx-auto mt-1 mb-5">
              {queueFilter === 'all'
                ? "Every due customer has either settled or has a future commitment recorded. You're completely up to date."
                : 'Switch tabs or view your full invoice book to review other accounts.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              {queueFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setQueueFilter('all')}
                  className="px-4 py-2 bg-surface hover:bg-surface-subtle text-text-primary border border-border text-xs font-semibold rounded-btn transition-colors"
                >
                  Show all follow-ups
                </button>
              ) : (
                <Link
                  to="/invoices"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs transition-colors focus-ring"
                >
                  <span>View all invoices</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Coming Up This Week Section */}
      <ComingUpSection
        invoices={comingUpInvoices}
        customers={customers}
        onDraftReminder={(inv, cust) =>
          setReminderTarget({
            invoices: [inv],
            customer: cust,
          })
        }
      />

      {/* Global Action Modals */}
      <ReminderDraftModal
        isOpen={!!reminderTarget}
        onClose={() => setReminderTarget(null)}
        invoices={reminderTarget?.invoices || []}
        customer={reminderTarget?.customer || null}
        associatedPromise={reminderTarget?.promise}
      />

      <PromiseModal
        isOpen={!!promiseTarget}
        onClose={() => setPromiseTarget(null)}
        invoice={promiseTarget?.invoice}
        customerId={promiseTarget?.customerId}
      />

      <MarkPaidModal
        isOpen={!!markPaidTarget}
        onClose={() => setMarkPaidTarget(null)}
        invoice={markPaidTarget}
      />

      <AddNoteModal
        isOpen={!!noteTarget}
        onClose={() => setNoteTarget(null)}
        customer={noteTarget?.customer || null}
        invoiceId={noteTarget?.invoiceId}
      />

      {/* Post-Call Quick Prompt Modal */}
      {postCallTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-call-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPostCallTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-border rounded-card w-full max-w-md p-6 shadow-subtle">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center flex-shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="post-call-title" className="text-base font-bold text-text-primary">
                    How did the call go?
                  </h2>
                  <p className="text-xs text-text-secondary">
                    {postCallTarget.customer.name} • {formatINR(postCallTarget.outstandingAmount)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPostCallTarget(null)}
                className="p-1 text-text-secondary hover:text-text-primary rounded-md"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = postCallTarget;
                  setPostCallTarget(null);
                  setPromiseTarget({
                    invoice: target.invoice,
                    customerId: target.customer.id,
                  });
                }}
                className="w-full flex items-center gap-3 p-3.5 rounded-btn bg-attention-soft/70 hover:bg-attention-soft text-attention-text border border-attention/40 font-semibold text-sm transition-colors text-left focus-ring"
              >
                <CalendarClock className="w-5 h-5 flex-shrink-0" />
                <div>
                  <div>Picked up & Promised a Date</div>
                  <div className="text-xs font-normal opacity-85">Record the new payment date they gave</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = postCallTarget;
                  setPostCallTarget(null);
                  setMarkPaidTarget(target.invoice);
                }}
                className="w-full flex items-center gap-3 p-3.5 rounded-btn bg-success-soft/70 hover:bg-success-soft text-success-text border border-success/40 font-semibold text-sm transition-colors text-left focus-ring"
              >
                <CheckCircle className="w-5 h-5 flex-shrink-0" />
                <div>
                  <div>Customer Paid / Transferred</div>
                  <div className="text-xs font-normal opacity-85">Mark this bill as paid or partially paid</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = postCallTarget;
                  addActivity(
                    target.customer.id,
                    `Called ${target.customer.name} regarding #${target.invoice.number} — no answer / phone busy`,
                    'note',
                    target.invoice.id
                  );
                  if (!doneTodayIds.includes(target.invoice.id)) {
                    toggleDoneToday(target.invoice.id);
                  }
                  showToast(`Logged: No answer from ${target.customer.name}`);
                  setPostCallTarget(null);
                }}
                className="w-full flex items-center gap-3 p-3.5 rounded-btn bg-surface-subtle hover:bg-border/50 text-text-primary border border-border font-semibold text-sm transition-colors text-left focus-ring"
              >
                <PhoneOff className="w-5 h-5 text-text-secondary flex-shrink-0" />
                <div>
                  <div>Didn't Answer / Busy</div>
                  <div className="text-xs font-normal text-text-secondary">Save call attempt & mark handled for today</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
