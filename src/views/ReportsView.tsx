import React, { useMemo } from 'react';
import { useStore } from '../store/useStore';
import {
  calculateAgeingReport,
  getTopOverdueCustomers,
  formatINR,
  getOutstanding,
} from '../lib/business-logic';
import { Download, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { startOfMonth, isAfter, parseISO } from 'date-fns';
import { MotionNumber } from '../components/common/MotionNumber';

export const ReportsView: React.FC = () => {
  const invoices = useStore((s) => s.invoices);
  const customers = useStore((s) => s.customers);
  const promises = useStore((s) => s.promises);

  const today = new Date();
  const monthStart = startOfMonth(today);

  // 1. Ageing Report
  const ageingReport = useMemo(() => calculateAgeingReport(invoices, today), [invoices, today]);

  // 2. Top 5 Overdue Customers
  const topOverdue = useMemo(
    () => getTopOverdueCustomers(customers, invoices, today),
    [customers, invoices, today]
  );

  // 3. Collections this month
  const { amountCollectedThisMonth } = useMemo(() => {
    let collected = 0;
    for (const inv of invoices) {
      if (inv.amountPaid > 0) {
        collected += inv.amountPaid;
      }
    }
    return {
      amountCollectedThisMonth: collected,
    };
  }, [invoices]);

  // 4. Promise Kept Rate
  const { keptCount, missedCount, keptRate } = useMemo(() => {
    const kept = promises.filter((p) => p.outcome === 'kept').length;
    const missed = promises.filter((p) => p.outcome === 'missed').length;
    const totalResolved = kept + missed;
    const rate = totalResolved > 0 ? Math.round((kept / totalResolved) * 100) : 0;
    return { keptCount: kept, missedCount: missed, keptRate: rate };
  }, [promises]);

  // CSV Export for Reports
  const exportReportsCsv = () => {
    const lines = [
      'PennyBack Receivables & Ageing Report',
      `Generated on: ${today.toLocaleDateString()}`,
      '',
      'AGEING BUCKETS',
      'Bucket,Invoice Count,Total Amount (INR),Percentage of Total',
      ...ageingReport.buckets.map(
        (b) => `"${b.label}",${b.count},${b.amount},"${b.percentage}%"`
      ),
      `Total Outstanding,,${ageingReport.totalOutstanding},100%`,
      '',
      'TOP 5 CUSTOMERS BY OVERDUE AMOUNT',
      'Customer Name,City,Overdue Invoices Count,Overdue Amount (INR)',
      ...topOverdue.map(
        (item) => `"${item.customer.name}","${item.customer.city}",${item.invoiceCount},${item.overdueAmount}`
      ),
      '',
      'PROMISE RECOVERY RATE',
      `Promises Kept,${keptCount}`,
      `Promises Missed,${missedCount}`,
      `Promise Honour Rate,${keptRate}%`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pennyback_reports_${today.toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Prism progression from Cobalt (not due) through Teal/Gold to Rose/Crimson (61+)
  const bucketStyles: Record<string, { bg: string; text: string; patternBadge: string }> = {
    not_due: { bg: '#2563EB', text: '#FFFFFF', patternBadge: '○' },
    '1_30': { bg: '#2DD4BF', text: '#090B10', patternBadge: '◐' },
    '31_60': { bg: '#F59E0B', text: '#090B10', patternBadge: '◑' },
    '61_90': { bg: '#FB7185', text: '#090B10', patternBadge: '●' },
    '90_plus': { bg: '#BE123C', text: '#FFFFFF', patternBadge: '▲' },
  };

  return (
    <div className="space-y-6">
      {/* Title & CSV Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Reports</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            Ageing analysis, credit exposure, and recovery reliability metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={exportReportsCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface hover:bg-surface-subtle text-text-primary border border-border text-xs font-semibold rounded-btn transition-colors tap-target self-start sm:self-auto focus-ring"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export all reports (CSV)</span>
        </button>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          style={{ animationDelay: '0ms' }}
          className="motion-shimmer-card bg-surface border border-border rounded-card p-4 shadow-2xs hover:-translate-y-0.5 hover:shadow-card transition-all duration-300 animate-glide-in group"
        >
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
            <span>Promise honour rate</span>
            <CheckCircle className="w-4 h-4 text-success-text motion-icon-float" />
          </div>
          <div className="text-2xl font-bold text-text-primary tabular-nums">
            <MotionNumber value={keptRate} format="percent" />
          </div>
          <p className="text-[11px] text-text-secondary mt-0.5">
            {keptCount} kept vs {missedCount} broken promises
          </p>
        </div>

        <div
          style={{ animationDelay: '70ms' }}
          className="motion-shimmer-card bg-surface border border-border rounded-card p-4 shadow-2xs hover:-translate-y-0.5 hover:shadow-card transition-all duration-300 animate-glide-in group"
        >
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
            <span>Collections realized</span>
            <TrendingUp className="w-4 h-4 text-primary motion-icon-float" />
          </div>
          <div className="text-2xl font-bold text-primary tabular-nums">
            <MotionNumber value={amountCollectedThisMonth} format="inr" />
          </div>
          <p className="text-[11px] text-text-secondary mt-0.5">Cumulative payments cleared</p>
        </div>

        <div
          style={{ animationDelay: '140ms' }}
          className="motion-shimmer-card bg-surface border border-border rounded-card p-4 shadow-2xs hover:-translate-y-0.5 hover:shadow-card transition-all duration-300 animate-glide-in group"
        >
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
            <span>Critical overdue (60+ days)</span>
            <AlertTriangle className="w-4 h-4 text-danger-text motion-icon-float" />
          </div>
          <div className="text-2xl font-bold text-danger-text tabular-nums">
            <MotionNumber
              value={
                (ageingReport.buckets.find((b) => b.key === '61_90')?.amount || 0) +
                (ageingReport.buckets.find((b) => b.key === '90_plus')?.amount || 0)
              }
              format="inr"
            />
          </div>
          <p className="text-[11px] text-danger-text/80 mt-0.5">High recovery risk</p>
        </div>
      </div>

      {/* Ageing Buckets Chart & Table */}
      <section aria-label="Ageing Buckets" className="bg-surface border border-border rounded-card p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-text-primary">Receivables Ageing Buckets</h2>
            <p className="text-xs text-text-secondary">
              Distribution of ₹{formatINR(ageingReport.totalOutstanding).replace('₹', '')} total credit
            </p>
          </div>
        </div>

        {/* Minimal Accessible SVG Stacked Bar Chart with direct value labels */}
        <div className="space-y-3 mb-6">
          <div
            className="w-full h-10 rounded-btn overflow-hidden flex border border-border/80 shadow-2xs"
            role="img"
            aria-label="Ageing proportion visual bar"
          >
            {ageingReport.buckets.map((b, idx) => {
              if (b.percentage <= 0) return null;
              const style = bucketStyles[b.key] || { bg: '#7d7abc', text: '#FFFFFF', patternBadge: '•' };
              return (
                <div
                  key={b.key}
                  style={{
                    width: `${b.percentage}%`,
                    backgroundColor: style.bg,
                    color: style.text,
                    animationDelay: `${idx * 65}ms`,
                  }}
                  title={`${b.label}: ${formatINR(b.amount)} (${b.percentage}%)`}
                  className="h-full motion-bar-grow transition-all hover:opacity-95 flex items-center justify-center font-bold text-[11px] px-1 select-none overflow-hidden"
                >
                  {b.percentage >= 9 && (
                    <span className="truncate">
                      {style.patternBadge} {b.percentage}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Patterned & labelled legend so chart does not rely on colour alone */}
          <div className="flex items-center gap-3.5 flex-wrap text-xs pt-1">
            {ageingReport.buckets.map((b) => {
              const style = bucketStyles[b.key] || { bg: '#7d7abc', text: '#FFFFFF', patternBadge: '•' };
              return (
                <div key={b.key} className="flex items-center gap-1.5">
                  <span
                    className="w-4 h-4 rounded-xs flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                    style={{ backgroundColor: style.bg, color: style.text }}
                  >
                    {style.patternBadge}
                  </span>
                  <span className="text-text-secondary">
                    {b.label}: <strong className="text-text-primary font-mono">{b.percentage}%</strong>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ageing Table */}
        <div className="border border-border rounded-btn overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-border text-text-secondary">
              <tr>
                <th className="p-3 font-semibold">Bucket</th>
                <th className="p-3 font-semibold">Count</th>
                <th className="p-3 font-semibold text-right">Amount (₹)</th>
                <th className="p-3 font-semibold text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {ageingReport.buckets.map((b) => {
                const style = bucketStyles[b.key] || { bg: '#7d7abc', text: '#FFFFFF', patternBadge: '•' };
                return (
                  <tr key={b.key} className="hover:bg-surface-subtle transition-colors">
                    <td className="p-3 font-medium text-text-primary flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                        style={{ backgroundColor: style.bg, color: style.text }}
                      >
                        {style.patternBadge}
                      </span>
                      <span>{b.label}</span>
                    </td>
                    <td className="p-3 text-text-secondary font-mono">{b.count} invoices</td>
                    <td className="p-3 text-right font-bold text-text-primary tabular-nums">
                      {formatINR(b.amount)}
                    </td>
                    <td className="p-3 text-right font-mono text-text-secondary">
                      {b.percentage}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top 5 Customers by Overdue Amount */}
      <section aria-label="Top Overdue Customers" className="bg-surface border border-border rounded-card p-6 shadow-2xs">
        <h2 className="text-base font-bold text-text-primary mb-1">
          Top 5 Customers by Overdue Balance
        </h2>
        <p className="text-xs text-text-secondary mb-4">
          Focus collection calls here for maximum cash recovery impact.
        </p>

        {topOverdue.length > 0 ? (
          <div className="space-y-3">
            {topOverdue.map((item, idx) => {
              const maxOverdue = topOverdue[0]?.overdueAmount || 1;
              const barPercent = Math.round((item.overdueAmount / maxOverdue) * 100);

              return (
                <div
                  key={item.customer.id}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="p-3 bg-surface-subtle border border-border rounded-btn hover:border-primary/40 transition-colors animate-glide-in"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-text-secondary font-bold">#{idx + 1}</span>
                      <Link
                        to={`/customers/${item.customer.id}`}
                        className="font-bold text-text-primary hover:text-primary transition-colors hover:underline"
                      >
                        {item.customer.name}
                      </Link>
                      <span className="text-[11px] text-text-secondary">({item.customer.city})</span>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-danger-text text-sm tabular-nums">
                        <MotionNumber value={item.overdueAmount} format="inr" />
                      </span>
                      <span className="text-[11px] text-text-secondary block">
                        {item.invoiceCount} overdue {item.invoiceCount === 1 ? 'bill' : 'bills'}
                      </span>
                    </div>
                  </div>

                  {/* Relative bar */}
                  <div className="w-full bg-border/40 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-danger h-full rounded-full motion-bar-grow"
                      style={{ width: `${barPercent}%`, animationDelay: `${idx * 80 + 120}ms` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-text-secondary py-4 text-center">No overdue balances currently.</p>
        )}
      </section>
    </div>
  );
};
