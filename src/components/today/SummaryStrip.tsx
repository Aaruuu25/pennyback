import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CalendarDays, Wallet, ArrowRight, CalendarClock } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { getOutstanding } from '../../lib/business-logic';
import { getUiLabels } from '../../lib/i18n';
import { MotionNumber } from '../common/MotionNumber';
import { startOfDay, parseISO, differenceInCalendarDays, isSameDay } from 'date-fns';

export const SummaryStrip: React.FC = () => {
  const invoices = useStore((s) => s.invoices);
  const promises = useStore((s) => s.promises);
  const uiLanguage = useStore((s) => s.settings.uiLanguage);
  const t = getUiLabels(uiLanguage);
  const setInvoiceFilter = useStore((s) => s.setInvoiceFilter);
  const navigate = useNavigate();

  const today = startOfDay(new Date());

  let totalOutstanding = 0;
  let overdueAmount = 0;
  let dueNext7DaysAmount = 0;

  for (const inv of invoices) {
    const outstanding = getOutstanding(inv);
    if (outstanding <= 0) continue;

    totalOutstanding += outstanding;
    const due = startOfDay(parseISO(inv.dueDate));
    const diff = differenceInCalendarDays(due, today);

    if (diff < 0) {
      overdueAmount += outstanding;
    } else if (diff <= 7) {
      dueNext7DaysAmount += outstanding;
    }
  }

  // Promises due today
  const promisesDueToday = promises.filter((p) => {
    if (p.outcome !== 'pending') return false;
    const pDate = startOfDay(parseISO(p.promisedDate));
    return isSameDay(pDate, today);
  });
  const promisesTodayCount = promisesDueToday.length;
  const promisesTodayAmount = promisesDueToday.reduce((sum, p) => sum + p.amount, 0);

  const handleCardClick = (filter: 'unpaid' | 'overdue' | 'due_this_week' | 'missed') => {
    setInvoiceFilter(filter);
    navigate('/invoices');
  };

  return (
    <section aria-label="Receivables summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
      {/* 1. Total to Collect */}
      <button
        type="button"
        onClick={() => handleCardClick('unpaid')}
        style={{ animationDelay: '0ms' }}
        className="motion-shimmer-card text-left bg-gradient-to-br from-surface via-surface to-primary/[0.08] dark:to-primary/[0.15] border border-border rounded-card p-4 hover:border-primary/60 hover:-translate-y-1 hover:shadow-card-hover transition-all duration-300 shadow-card group tap-target focus-ring flex flex-col justify-between animate-glide-in"
      >
        <div>
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1.5">
            <span className="font-semibold text-text-primary">{t.totalToCollect}</span>
            <div className="w-8 h-8 rounded-btn bg-gradient-to-br from-primary/20 to-info/15 flex items-center justify-center motion-icon-float">
              <Wallet className="w-4 h-4 text-primary" />
            </div>
          </div>
          <div className="text-2xl font-bold text-text-primary tabular-nums mt-0.5">
            <MotionNumber value={totalOutstanding} format="inr" />
          </div>
          <p className="text-xs text-text-secondary mt-1">{t.totalToCollectSub}</p>
        </div>
        <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-primary font-medium group-hover:underline">
          <span>View all unpaid bills</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </button>

      {/* 2. Urgent / Overdue */}
      <button
        type="button"
        onClick={() => handleCardClick('overdue')}
        style={{ animationDelay: '60ms' }}
        className="motion-shimmer-card text-left bg-gradient-to-br from-surface via-surface to-danger/[0.08] dark:to-danger/[0.15] border border-border rounded-card p-4 hover:border-danger/60 hover:-translate-y-1 hover:shadow-card-hover transition-all duration-300 shadow-card group tap-target focus-ring flex flex-col justify-between animate-glide-in"
      >
        <div>
          <div className="flex items-center justify-between text-xs text-danger-text mb-1.5">
            <span className="font-semibold">{t.urgentOverdue}</span>
            <div className="w-8 h-8 rounded-btn bg-gradient-to-br from-danger/20 to-attention/15 flex items-center justify-center motion-icon-float">
              <AlertCircle className="w-4 h-4 text-danger-text" />
            </div>
          </div>
          <div className="text-2xl font-bold text-danger-text tabular-nums mt-0.5">
            <MotionNumber value={overdueAmount} format="inr" />
          </div>
          <p className="text-xs text-text-secondary mt-1">{t.urgentOverdueSub}</p>
        </div>
        <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-danger-text font-medium group-hover:underline">
          <span>View overdue bills</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </button>

      {/* 3. Due in Next 7 Days */}
      <button
        type="button"
        onClick={() => handleCardClick('due_this_week')}
        style={{ animationDelay: '120ms' }}
        className="motion-shimmer-card text-left bg-gradient-to-br from-surface via-surface to-info/[0.09] dark:to-info/[0.15] border border-border rounded-card p-4 hover:border-info/60 hover:-translate-y-1 hover:shadow-card-hover transition-all duration-300 shadow-card group tap-target focus-ring flex flex-col justify-between animate-glide-in"
      >
        <div>
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1.5">
            <span className="font-semibold text-text-primary">{t.dueThisWeek}</span>
            <div className="w-8 h-8 rounded-btn bg-gradient-to-br from-info/25 to-primary/15 flex items-center justify-center motion-icon-float">
              <CalendarDays className="w-4 h-4 text-info-text" />
            </div>
          </div>
          <div className="text-2xl font-bold text-text-primary tabular-nums mt-0.5">
            <MotionNumber value={dueNext7DaysAmount} format="inr" />
          </div>
          <p className="text-xs text-text-secondary mt-1">{t.dueThisWeekSub}</p>
        </div>
        <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-info-text font-medium group-hover:underline">
          <span>View upcoming bills</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </button>

      {/* 4. Promises for Today */}
      <button
        type="button"
        onClick={() => handleCardClick('missed')}
        style={{ animationDelay: '180ms' }}
        className="motion-shimmer-card text-left bg-gradient-to-br from-surface via-surface to-attention/[0.09] dark:to-attention/[0.15] border border-border rounded-card p-4 hover:border-attention/60 hover:-translate-y-1 hover:shadow-card-hover transition-all duration-300 shadow-card group tap-target focus-ring flex flex-col justify-between animate-glide-in"
      >
        <div>
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1.5">
            <span className="font-semibold text-text-primary">{t.promisesToday}</span>
            <div className="w-8 h-8 rounded-btn bg-gradient-to-br from-attention/25 to-danger/15 flex items-center justify-center motion-icon-float">
              <CalendarClock className="w-4 h-4 text-attention-text" />
            </div>
          </div>
          <div className="text-2xl font-bold text-text-primary tabular-nums mt-0.5">
            <MotionNumber value={promisesTodayCount} />{' '}
            <span className="text-sm font-normal text-text-secondary">
              (<MotionNumber value={promisesTodayAmount} format="inr" />)
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1">{t.promisesTodaySub}</p>
        </div>
        <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-attention-text font-medium group-hover:underline">
          <span>Track promises</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </button>
    </section>
  );
};
