import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useStore } from '../store/useStore';
import { formatINR, getOutstanding, getInvoiceStatus } from '../lib/business-logic';

interface CorridorStoryBeatsProps {
  activeStation: number;
}

/**
 * Act 3 — Kinetic Typography Story Beats & End-of-Aisle Portal.
 * Renders editorial Instrument Serif story beats for stations 1–4 using live store stats.
 */
export const CorridorStoryBeats: React.FC<CorridorStoryBeatsProps> = ({ activeStation }) => {
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const promises = useStore((s) => s.promises);
  const activities = useStore((s) => s.activities);

  const stats = useMemo(() => {
    let totalOutstanding = 0;
    let overdueCount = 0;
    let overdueAmount = 0;

    for (const inv of invoices) {
      const out = getOutstanding(inv);
      totalOutstanding += out;
      if (getInvoiceStatus(inv) === 'overdue') {
        overdueCount += 1;
        overdueAmount += out;
      }
    }

    const reminderCount = activities.filter((a) => a.type === 'reminder').length;
    const pendingPromises = promises.filter((p) => p.outcome === 'pending').length;

    return {
      totalOutstanding,
      overdueCount,
      overdueAmount,
      reminderCount,
      pendingPromises,
    };
  }, [invoices, promises, activities]);

  if (activeStation <= 0) return null;

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center px-6 pointer-events-none">
      <div
        key={activeStation}
        className="max-w-lg w-full text-center animate-glide-in"
      >
        {activeStation === 1 && (
          <div className="space-y-3 bg-surface/55 backdrop-blur-md border border-border/60 rounded-2xl px-6 py-7 shadow-subtle">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary text-[10px] font-bold uppercase tracking-widest">
              01 • The Ledger
            </span>
            <h2 className="text-3xl sm:text-5xl font-display tracking-tight text-text-primary leading-[1.08]">
              Every credit sale <span className="italic text-info">leaves a trail.</span>
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary">
              Tracking {invoices.length} invoice{invoices.length === 1 ? '' : 's'} across{' '}
              {customers.length} customer{customers.length === 1 ? '' : 's'} •{' '}
              <span className="font-semibold text-text-primary">
                {formatINR(stats.totalOutstanding)}
              </span>{' '}
              open
            </p>
          </div>
        )}

        {activeStation === 2 && (
          <div className="space-y-3 bg-surface/55 backdrop-blur-md border border-border/60 rounded-2xl px-6 py-7 shadow-subtle">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-info-soft text-info-text text-[10px] font-bold uppercase tracking-widest">
              02 • Follow-Ups
            </span>
            <h2 className="text-3xl sm:text-5xl font-display tracking-tight text-text-primary leading-[1.08]">
              Polite nudges, <span className="italic text-primary">never awkward.</span>
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary">
              {stats.reminderCount} reminder{stats.reminderCount === 1 ? '' : 's'} sent •{' '}
              {stats.pendingPromises} payment promise{stats.pendingPromises === 1 ? '' : 's'} active
            </p>
          </div>
        )}

        {activeStation === 3 && (
          <div className="space-y-3 bg-surface/60 backdrop-blur-md border border-danger/40 rounded-2xl px-6 py-7 shadow-[0_18px_50px_-14px_rgba(251,113,133,0.28)]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-danger-soft text-danger-text text-[10px] font-bold uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-danger animate-ping" />
              03 • Overdue Radar
            </span>
            <h2 className="text-3xl sm:text-5xl font-display tracking-tight text-text-primary leading-[1.08]">
              We spot what&apos;s{' '}
              <span className="italic text-danger animate-pulse">overdue.</span>
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary">
              {stats.overdueCount > 0 ? (
                <>
                  <span className="font-semibold text-danger-text">
                    {stats.overdueCount} overdue ({formatINR(stats.overdueAmount)})
                  </span>{' '}
                  flagged by urgency.
                </>
              ) : (
                'Zero overdue accounts right now — looking sharp.'
              )}
            </p>
          </div>
        )}

        {activeStation === 4 && (
          <div className="relative pointer-events-auto space-y-4 bg-surface/80 backdrop-blur-xl border border-info/45 rounded-2xl px-7 py-8 shadow-[0_24px_64px_-16px_rgba(45,212,191,0.35)]">
            <div
              aria-hidden="true"
              className="absolute -inset-6 -z-10 rounded-3xl blur-2xl opacity-35"
              style={{
                background: 'radial-gradient(circle, rgba(37,99,235,0.45) 0%, rgba(45,212,191,0.35) 55%, transparent 75%)',
              }}
            />
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-info-soft text-info-text text-[10px] font-bold uppercase tracking-widest">
              <Sparkles className="w-3 h-3" />
              04 • Portal Ready
            </span>
            <h2 className="text-3xl sm:text-5xl font-display tracking-tight text-text-primary leading-[1.08]">
              Step into <span className="italic text-info">PennyBack.</span>
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary">
              Your 2-minute daily collection queue is ready.
            </p>
            <div className="pt-2">
              <Link
                to="/today"
                className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-btn bg-gradient-to-r from-primary to-info text-text-on-primary font-semibold text-base shadow-card hover:shadow-card-hover active:scale-[0.98] transition-all focus-ring"
              >
                <span>Enter PennyBack</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
