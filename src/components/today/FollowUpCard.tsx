import React, { useState } from 'react';
import {
  MessageSquare,
  CalendarClock,
  CheckCircle,
  Clock,
  StickyNote,
  AlertTriangle,
  AlertCircle,
  ChevronDown,
  Check,
  Phone,
} from 'lucide-react';
import { PriorityItem } from '../../types';
import { formatINR, formatDDMMM } from '../../lib/business-logic';
import { getUiLabels } from '../../lib/i18n';
import { useStore } from '../../store/useStore';
import { Link } from 'react-router-dom';

interface Props {
  item: PriorityItem;
  groupedCount?: number;
  groupedTotalAmount?: number;
  isFocused: boolean;
  onFocus: () => void;
  onDraftReminder: () => void;
  onRecordPromise: () => void;
  onMarkPaid: () => void;
  onAddNote: () => void;
  onCallStarted?: () => void;
}

export const FollowUpCard: React.FC<Props> = ({
  item,
  groupedCount = 1,
  groupedTotalAmount,
  isFocused,
  onFocus,
  onDraftReminder,
  onRecordPromise,
  onMarkPaid,
  onAddNote,
  onCallStarted,
}) => {
  const snoozeInvoice = useStore((s) => s.snoozeInvoice);
  const doneTodayIds = useStore((s) => s.doneTodayIds);
  const toggleDoneToday = useStore((s) => s.toggleDoneToday);
  const uiLanguage = useStore((s) => s.settings.uiLanguage);
  const t = getUiLabels(uiLanguage);

  const [isSnoozeOpen, setIsSnoozeOpen] = useState(false);
  const isDoneToday = doneTodayIds.includes(item.invoice.id);

  const isMissedPromise = item.associatedPromise?.outcome === 'missed';
  const isPromiseToday = item.primaryReason.includes('Promised to pay today');

  // Left border in semantic status color
  const statusBorderClass = isMissedPromise || item.daysOverdue > 0
    ? 'border-l-4 border-l-danger'
    : isPromiseToday
    ? 'border-l-4 border-l-attention'
    : 'border-l-4 border-l-info';

  // 2-letter avatar initials
  const initials = item.customer.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <article
      tabIndex={0}
      onFocus={onFocus}
      aria-label={`Follow-up for ${item.customer.name}, invoice ${item.invoice.number}`}
      className={`bg-surface border rounded-card p-4 sm:p-5 transition-all outline-none ${statusBorderClass} ${
        isDoneToday
          ? 'opacity-65 bg-surface-subtle border-border shadow-2xs'
          : isFocused
          ? 'border-primary ring-2 ring-info/40 shadow-card-hover'
          : 'border-border hover:border-primary/40 shadow-card hover:shadow-card-hover'
      }`}
    >
      {/* 1. Header Row: Avatar, Customer, Contact & Amount */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          {/* Customer Initials Avatar */}
          <div
            aria-hidden="true"
            className="hidden sm:flex w-10 h-10 rounded-full bg-primary-soft text-primary border border-primary/20 items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5"
          >
            {initials}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={`/customers/${item.customer.id}`}
                className="text-base sm:text-lg font-bold text-text-primary hover:text-primary transition-colors hover:underline"
              >
                {item.customer.name}
              </Link>
              <span className="text-xs text-text-secondary bg-surface-subtle border border-border px-2 py-0.5 rounded-full font-medium">
                {item.customer.city}
              </span>
            </div>

            <div className="flex items-center gap-2.5 mt-1.5 text-xs text-text-secondary flex-wrap">
              <span className="font-mono font-semibold text-text-primary bg-surface-subtle px-1.5 py-0.5 rounded border border-border/60">
                {groupedCount > 1 ? `${groupedCount} bills combined` : `Bill #${item.invoice.number}`}
              </span>
              <span>•</span>
              <span>Due: <strong className="text-text-primary font-medium">{formatDDMMM(item.invoice.dueDate)}</strong></span>
              
              {/* Quick phone link if available */}
              {item.customer.phone && (
                <>
                  <span>•</span>
                  <a
                    href={`tel:${item.customer.phone}`}
                    onClick={() => onCallStarted?.()}
                    className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                    title="Click to call customer phone"
                  >
                    <Phone className="w-3 h-3 text-primary" />
                    <span>{item.customer.phone}</span>
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Amount & Status Badges */}
        <div className="flex sm:flex-col justify-between sm:items-end items-center gap-1.5 border-t sm:border-t-0 pt-2 sm:pt-0 border-border/40">
          <div className="text-right">
            <span className="text-[11px] text-text-secondary block">{t.pendingBalance}</span>
            <span className="text-xl sm:text-2xl font-bold text-text-primary tabular-nums">
              {formatINR(groupedTotalAmount ?? item.outstandingAmount)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {isMissedPromise ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-danger-soft text-danger-text border border-danger/30">
                <AlertCircle className="w-3.5 h-3.5 text-danger-text" />
                <span>Broke payment promise</span>
              </span>
            ) : isPromiseToday ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-attention-soft text-attention-text border border-attention/30">
                <CalendarClock className="w-3.5 h-3.5 text-attention-text" />
                <span>Promised to pay today</span>
              </span>
            ) : item.daysOverdue > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-danger-soft text-danger-text border border-danger/30">
                <AlertTriangle className="w-3.5 h-3.5 text-danger-text" />
                <span>{item.daysOverdue} days late</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-info-soft text-info-text border border-info/30">
                <Clock className="w-3.5 h-3.5 text-info-text" />
                <span>Due in {Math.abs(item.daysOverdue)} days</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Transparent Plain Language Reason Banner (Human & Friendly) */}
      <div
        className={`p-3 rounded-btn text-xs sm:text-sm mb-3.5 flex items-start gap-2.5 ${
          isMissedPromise
            ? 'bg-danger-soft text-danger-text border border-danger/30'
            : isPromiseToday
            ? 'bg-attention-soft text-attention-text border border-attention/30'
            : 'bg-surface-subtle text-text-primary border border-border'
        }`}
      >
        <div className="mt-0.5 flex-shrink-0">
          {isMissedPromise ? (
            <AlertCircle className="w-4 h-4 text-danger-text" />
          ) : isPromiseToday ? (
            <CalendarClock className="w-4 h-4 text-attention-text" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-text-secondary" />
          )}
        </div>
        <div className="flex-1">
          <p className="font-bold leading-snug">{item.primaryReason}</p>
          <div className="text-xs opacity-85 mt-1 flex items-center justify-between gap-2 flex-wrap">
            <span>
              {isMissedPromise
                ? '⚠️ Verbal commitment broken. Please call or message them first.'
                : isPromiseToday
                ? '🤝 Follow up to confirm the bank transfer or cash deposit.'
                : item.daysOverdue > 0
                ? '⏰ Past credit due date. Send a reminder today.'
                : '📅 Upcoming credit invoice. Gentle reminder.'}
            </span>
            <span className="font-semibold text-[11px] opacity-75">
              Urgency: {item.score} pts
            </span>
          </div>
        </div>
      </div>

      {/* 3. Action Rows: Contact First, Then Log Outcome */}
      <div className="space-y-2 pt-2 border-t border-border/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Primary Contact Actions */}
          <div className="flex items-center gap-2 flex-wrap flex-1">
            <button
              type="button"
              onClick={onDraftReminder}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-primary text-text-on-primary text-xs sm:text-sm font-semibold rounded-btn hover:bg-primary-hover active:scale-[0.98] shadow-xs transition-all tap-target focus-ring"
              title="Open ready-to-send WhatsApp / SMS reminder"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{t.whatsappBtn}</span>
            </button>

            {item.customer.phone && (
              <a
                href={`tel:${item.customer.phone}`}
                onClick={() => onCallStarted?.()}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface hover:bg-surface-subtle active:scale-[0.98] text-text-primary border border-border text-xs sm:text-sm font-medium rounded-btn transition-all tap-target focus-ring"
                title="Call customer directly on phone"
              >
                <Phone className="w-3.5 h-3.5 text-primary" />
                <span>{t.callBtn}</span>
              </a>
            )}
          </div>

          {/* Handled Today Checkbox */}
          <button
            type="button"
            onClick={() => toggleDoneToday(item.invoice.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-btn border transition-colors tap-target focus-ring ${
              isDoneToday
                ? 'bg-success-soft text-success-text border-success/40'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-subtle hover:text-text-primary'
            }`}
            title={isDoneToday ? 'Mark as incomplete' : 'Mark as handled today'}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isDoneToday ? t.handledToday : t.markHandled}</span>
          </button>
        </div>

        {/* Secondary Outcome Actions: What happened? */}
        <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
          <span className="text-text-secondary font-medium mr-1 hidden sm:inline">{t.whatDidTheySay}</span>
          
          <button
            type="button"
            onClick={onRecordPromise}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface hover:bg-attention-soft/50 text-text-primary border border-border hover:border-attention/50 font-medium rounded-btn transition-colors tap-target focus-ring"
            title="Customer gave a new payment date"
          >
            <CalendarClock className="w-3.5 h-3.5 text-attention-text" />
            <span>{t.promisedDateBtn}</span>
          </button>

          <button
            type="button"
            onClick={onMarkPaid}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface hover:bg-success-soft/50 text-text-primary border border-border hover:border-success/50 font-medium rounded-btn transition-colors tap-target focus-ring"
            title="Customer transferred money or paid"
          >
            <CheckCircle className="w-3.5 h-3.5 text-success-text" />
            <span>{t.gotPaymentBtn}</span>
          </button>

          <button
            type="button"
            onClick={onAddNote}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-border font-medium rounded-btn transition-colors tap-target focus-ring"
            title="Add a quick note on this customer"
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span>{t.noteBtn}</span>
          </button>

          {/* Snooze Dropdown */}
          <div className="relative ml-auto">
            <button
              type="button"
              onClick={() => setIsSnoozeOpen(!isSnoozeOpen)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-surface hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-border font-medium rounded-btn transition-colors tap-target focus-ring"
              title="Remind me later"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{t.snoozeBtn}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {isSnoozeOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onMouseDown={() => setIsSnoozeOpen(false)}
                  aria-hidden="true"
                />
                <div
                  className="absolute right-0 bottom-full mb-1 z-20 w-40 bg-surface border border-border rounded-btn shadow-subtle py-1 text-xs animate-in fade-in"
                  role="menu"
                >
                <div className="px-3 py-1 text-[11px] font-semibold text-text-secondary border-b border-border/50">
                  Remind me in:
                </div>
                <button
                  type="button"
                  onClick={() => {
                    snoozeInvoice(item.invoice.id, 1);
                    setIsSnoozeOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-surface-subtle text-text-primary"
                  role="menuitem"
                >
                  Tomorrow (1 day)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    snoozeInvoice(item.invoice.id, 3);
                    setIsSnoozeOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-surface-subtle text-text-primary"
                  role="menuitem"
                >
                  In 3 days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    snoozeInvoice(item.invoice.id, 7);
                    setIsSnoozeOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-surface-subtle text-text-primary"
                  role="menuitem"
                >
                  Next week (7 days)
                </button>
              </div>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
