import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  MessageSquare,
  TrendingUp,
  ShieldCheck,
  IndianRupee,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useStore, InvoiceFilterType } from '../store/useStore';
import {
  formatINR,
  getOutstanding,
  getInvoiceStatus,
  getTopOverdueCustomers,
} from '../lib/business-logic';

interface CorridorAisleProps {
  activeStation: number;
}

interface ShelfCardData {
  tag: string;
  title: string;
  metric: string;
  sub: string;
  accent: 'primary' | 'info' | 'attention' | 'danger';
  icon: React.ReactNode;
  to: string;
  invoiceFilter?: InvoiceFilterType;
}

interface ShelfBay {
  z: number;
  left: ShelfCardData;
  right: ShelfCardData;
}

const ACCENT_STYLES = {
  primary: {
    border: 'border-primary/35',
    glow: 'rgba(37, 99, 235, 0.24)',
    badge: 'bg-primary-soft text-primary',
    bar: 'bg-primary',
  },
  info: {
    border: 'border-info/35',
    glow: 'rgba(45, 212, 191, 0.24)',
    badge: 'bg-info-soft text-info-text',
    bar: 'bg-info',
  },
  attention: {
    border: 'border-attention/35',
    glow: 'rgba(245, 158, 11, 0.22)',
    badge: 'bg-attention-soft text-attention-text',
    bar: 'bg-attention',
  },
  danger: {
    border: 'border-danger/35',
    glow: 'rgba(251, 113, 133, 0.22)',
    badge: 'bg-danger-soft text-danger-text',
    bar: 'bg-danger',
  },
};

const STATUS_LABEL: Record<string, string> = {
  overdue: 'Overdue',
  due_today: 'Due Today',
  due_soon: 'Due Soon',
  partially_paid: 'Partially Paid',
  not_due: 'Scheduled',
  paid: 'Paid',
};

/**
 * 3D Perspective Liquid Glass Corridor ("Scroll to Walk" Act 2).
 * Displays the user's live PennyBack stats from useStore along 4 depth-staged aisle bays.
 * Driven at 60fps via CSS variables `--walk-z`, `--look-x`, `--look-y` on its parent container.
 */
export const CorridorAisle: React.FC<CorridorAisleProps> = ({ activeStation }) => {
  const navigate = useNavigate();
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const promises = useStore((s) => s.promises);
  const activities = useStore((s) => s.activities);
  const doneTodayIds = useStore((s) => s.doneTodayIds);
  const settings = useStore((s) => s.settings);
  const setInvoiceFilter = useStore((s) => s.setInvoiceFilter);

  const handleShelfClick = (card: ShelfCardData) => {
    if (card.invoiceFilter) {
      setInvoiceFilter(card.invoiceFilter);
    }
    navigate(card.to);
  };

  const shelfBays = useMemo<ShelfBay[]>(() => {
    const customerMap = new Map(customers.map((c) => [c.id, c]));

    let totalBilled = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;
    let unpaidCount = 0;
    let paidCount = 0;
    let overdueCount = 0;
    let overdueAmount = 0;
    let dueTodayCount = 0;

    let spotlightInvoice = invoices[0];
    let spotlightOutstanding = spotlightInvoice ? getOutstanding(spotlightInvoice) : 0;

    for (const inv of invoices) {
      const out = getOutstanding(inv);
      const status = getInvoiceStatus(inv);
      totalBilled += inv.amount;
      totalCollected += inv.amountPaid || 0;
      totalOutstanding += out;

      if (out > 0) {
        unpaidCount += 1;
        if (out > spotlightOutstanding) {
          spotlightOutstanding = out;
          spotlightInvoice = inv;
        }
      } else {
        paidCount += 1;
      }

      if (status === 'overdue') {
        overdueCount += 1;
        overdueAmount += out;
      } else if (status === 'due_today') {
        dueTodayCount += 1;
      }
    }

    const spotlightCustomer = spotlightInvoice
      ? customerMap.get(spotlightInvoice.customerId)?.name || 'Customer'
      : null;
    const spotlightStatus = spotlightInvoice ? getInvoiceStatus(spotlightInvoice) : 'not_due';

    const reminderCount = activities.filter((a) => a.type === 'reminder').length;
    const pendingPromises = promises.filter((p) => p.outcome === 'pending');
    const keptPromises = promises.filter((p) => p.outcome === 'kept').length;
    const pendingPromiseAmount = pendingPromises.reduce((sum, p) => sum + p.amount, 0);

    const topOverdue = getTopOverdueCustomers(customers, invoices)[0];
    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;

    return [
      {
        z: -560,
        left: {
          tag: 'Top Invoice',
          title: spotlightInvoice
            ? `${spotlightInvoice.number} • ${spotlightCustomer}`
            : 'No Invoices Yet',
          metric: spotlightInvoice
            ? formatINR(spotlightOutstanding > 0 ? spotlightOutstanding : spotlightInvoice.amount)
            : '₹0',
          sub: spotlightInvoice
            ? `${STATUS_LABEL[spotlightStatus] || 'Active'} • Due ${spotlightInvoice.dueDate}`
            : 'Create your first invoice inside',
          accent: spotlightStatus === 'overdue' ? 'danger' : 'primary',
          icon: <FileText className="w-4 h-4" />,
          to: '/invoices',
          invoiceFilter: 'unpaid',
        },
        right: {
          tag: 'Total Receivable',
          title: `${customers.length} Customer${customers.length === 1 ? '' : 's'} Tracked`,
          metric: formatINR(totalOutstanding),
          sub: `${unpaidCount} open invoice${unpaidCount === 1 ? '' : 's'} • ${dueTodayCount} due today`,
          accent: 'info',
          icon: <IndianRupee className="w-4 h-4" />,
          to: '/invoices',
          invoiceFilter: 'unpaid',
        },
      },
      {
        z: -1160,
        left: {
          tag: 'Follow-Ups',
          title: `${activities.length} Logged Activit${activities.length === 1 ? 'y' : 'ies'}`,
          metric: `${reminderCount} Sent`,
          sub: `${doneTodayIds.length} cleared in Today's Queue`,
          accent: 'info',
          icon: <MessageSquare className="w-4 h-4" />,
          to: '/today',
        },
        right: {
          tag: 'Promise Tracker',
          title: `${keptPromises} Promise${keptPromises === 1 ? '' : 's'} Kept`,
          metric: `${pendingPromises.length} Pending`,
          sub:
            pendingPromises.length > 0
              ? `${formatINR(pendingPromiseAmount)} committed`
              : 'No pending payment promises',
          accent: 'attention',
          icon: <Clock className="w-4 h-4" />,
          to: '/invoices',
          invoiceFilter: 'missed',
        },
      },
      {
        z: -1760,
        left: {
          tag: 'Collected',
          title: `Of ${formatINR(totalBilled)} Total Billed`,
          metric: formatINR(totalCollected),
          sub: `${paidCount} of ${invoices.length} invoice${invoices.length === 1 ? '' : 's'} settled`,
          accent: 'primary',
          icon: <TrendingUp className="w-4 h-4" />,
          to: '/reports',
        },
        right: {
          tag: 'Overdue Radar',
          title: topOverdue
            ? `Top: ${topOverdue.customer.name}`
            : 'All Accounts On Time',
          metric: formatINR(overdueAmount),
          sub:
            overdueCount > 0
              ? `${overdueCount} overdue invoice${overdueCount === 1 ? '' : 's'} need attention`
              : 'Zero overdue invoices right now',
          accent: overdueCount > 0 ? 'danger' : 'info',
          icon: <ShieldCheck className="w-4 h-4" />,
          to: '/invoices',
          invoiceFilter: 'overdue',
        },
      },
      {
        z: -2360,
        left: {
          tag: 'Workspace',
          title: settings.businessName || 'PennyBack Workspace',
          metric: `${collectionRate}% Collected`,
          sub: `${settings.paymentTermsDays}-day default payment terms`,
          accent: 'info',
          icon: <CheckCircle2 className="w-4 h-4" />,
          to: '/settings',
        },
        right: {
          tag: 'Daily Flow',
          title: unpaidCount > 0 ? 'Ready to Collect' : 'All Caught Up',
          metric: unpaidCount > 0 ? `${unpaidCount} To Review` : 'All Clear',
          sub: 'Step into Today to act in 2 mins',
          accent: 'attention',
          icon: <Sparkles className="w-4 h-4" />,
          to: '/today',
        },
      },
    ];
  }, [customers, invoices, promises, activities, doneTodayIds, settings]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[5] overflow-hidden"
      style={{
        perspective: '980px',
        perspectiveOrigin: 'calc(50% + var(--look-x, 0) * 45px) calc(48% + var(--look-y, 0) * 30px)',
      }}
    >
      {/* 3D World Stage */}
      <div
        className="relative w-full h-full"
        style={{
          transformStyle: 'preserve-3d',
          transform:
            'rotateY(calc(var(--look-x, 0) * -4.5deg)) rotateX(calc(var(--look-y, 0) * 3deg)) translateZ(var(--walk-z, 0px))',
        }}
      >
        {/* Perspective Floor & Ceiling Prism Rails */}
        <div
          className="hidden sm:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[520px] pointer-events-none"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Left Floor Rail */}
          <div
            className="absolute bottom-0 left-0 w-[2px] h-[2800px] origin-bottom opacity-35 dark:opacity-50"
            style={{
              background: 'linear-gradient(to top, rgba(37,99,235,0.65), rgba(45,212,191,0.2), transparent)',
              transform: 'rotateX(90deg)',
            }}
          />
          {/* Right Floor Rail */}
          <div
            className="absolute bottom-0 right-0 w-[2px] h-[2800px] origin-bottom opacity-35 dark:opacity-50"
            style={{
              background: 'linear-gradient(to top, rgba(45,212,191,0.65), rgba(245,158,11,0.2), transparent)',
              transform: 'rotateX(90deg)',
            }}
          />
          {/* Left Ceiling Rail */}
          <div
            className="absolute top-0 left-0 w-[1.5px] h-[2800px] origin-top opacity-20 dark:opacity-35"
            style={{
              background: 'linear-gradient(to bottom, rgba(37,99,235,0.45), transparent)',
              transform: 'rotateX(-90deg)',
            }}
          />
          {/* Right Ceiling Rail */}
          <div
            className="absolute top-0 right-0 w-[1.5px] h-[2800px] origin-top opacity-20 dark:opacity-35"
            style={{
              background: 'linear-gradient(to bottom, rgba(245,158,11,0.4), transparent)',
              transform: 'rotateX(-90deg)',
            }}
          />
        </div>

        {/* Depth-Staged Liquid Glass Shelf Bays */}
        {shelfBays.map((bay, idx) => {
          const stationIndex = idx + 1;
          const dist = Math.abs(activeStation - stationIndex);
          const isPassed = activeStation > stationIndex;
          const isFocused = dist === 0;
          const isClickable = activeStation > 0 && !isPassed && dist <= 1;
          const leftStyle = ACCENT_STYLES[bay.left.accent];
          const rightStyle = ACCENT_STYLES[bay.right.accent];

          const depthClass = isPassed
            ? 'opacity-0 scale-105 pointer-events-none'
            : isFocused
            ? 'opacity-100 scale-100'
            : dist === 1
            ? 'opacity-75 scale-95'
            : 'opacity-35 scale-90';

          return (
            <div
              key={bay.z}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateZ(${bay.z}px)`,
              }}
            >
              {/* Left Aisle Shelf */}
              <button
                type="button"
                onClick={() => handleShelfClick(bay.left)}
                tabIndex={isClickable ? 0 : -1}
                style={{
                  transform: 'translateX(clamp(-430px, -27vw, -92px)) translateY(6px) rotateY(22deg)',
                  boxShadow: isFocused
                    ? `0 20px 50px -12px ${leftStyle.glow}`
                    : `0 12px 32px -12px ${leftStyle.glow}`,
                }}
                className={`text-left w-[158px] sm:w-[260px] rounded-2xl bg-surface/80 backdrop-blur-xl border ${leftStyle.border} p-3 sm:p-5 transition-all duration-500 ${depthClass} ${
                  isClickable ? 'pointer-events-auto cursor-pointer hover:border-primary/70' : 'pointer-events-none'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
                  <span className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${leftStyle.badge}`}>
                    {bay.left.icon}
                    <span className="truncate">{bay.left.tag}</span>
                  </span>
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${leftStyle.bar}`} />
                </div>
                <p className="text-[11px] sm:text-xs font-medium text-text-secondary truncate">{bay.left.title}</p>
                <p className="text-base sm:text-2xl font-bold text-text-primary tracking-tight mt-0.5 sm:mt-1 truncate">
                  {bay.left.metric}
                </p>
                <p className="text-[10px] sm:text-[11px] text-text-secondary/80 mt-1 sm:mt-1.5 line-clamp-2">{bay.left.sub}</p>
              </button>

              {/* Right Aisle Shelf */}
              <button
                type="button"
                onClick={() => handleShelfClick(bay.right)}
                tabIndex={isClickable ? 0 : -1}
                style={{
                  transform: 'translateX(clamp(92px, 27vw, 430px)) translateY(-8px) rotateY(-22deg)',
                  boxShadow: isFocused
                    ? `0 20px 50px -12px ${rightStyle.glow}`
                    : `0 12px 32px -12px ${rightStyle.glow}`,
                }}
                className={`text-left w-[158px] sm:w-[260px] rounded-2xl bg-surface/80 backdrop-blur-xl border ${rightStyle.border} p-3 sm:p-5 transition-all duration-500 ${depthClass} ${
                  isClickable ? 'pointer-events-auto cursor-pointer hover:border-primary/70' : 'pointer-events-none'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
                  <span className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${rightStyle.badge}`}>
                    {bay.right.icon}
                    <span className="truncate">{bay.right.tag}</span>
                  </span>
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${rightStyle.bar}`} />
                </div>
                <p className="text-[11px] sm:text-xs font-medium text-text-secondary truncate">{bay.right.title}</p>
                <p className="text-base sm:text-2xl font-bold text-text-primary tracking-tight mt-0.5 sm:mt-1 truncate">
                  {bay.right.metric}
                </p>
                <p className="text-[10px] sm:text-[11px] text-text-secondary/80 mt-1 sm:mt-1.5 line-clamp-2">{bay.right.sub}</p>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
