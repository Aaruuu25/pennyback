import React from 'react';
import { FileText, MessageSquare, TrendingUp, ShieldCheck, IndianRupee, CheckCircle2, Clock, Sparkles } from 'lucide-react';

interface CorridorAisleProps {
  activeStation: number;
}

interface ShelfBay {
  z: number;
  left: {
    tag: string;
    title: string;
    metric: string;
    sub: string;
    accent: 'primary' | 'info' | 'attention' | 'danger';
    icon: React.ReactNode;
  };
  right: {
    tag: string;
    title: string;
    metric: string;
    sub: string;
    accent: 'primary' | 'info' | 'attention' | 'danger';
    icon: React.ReactNode;
  };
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

const SHELF_BAYS: ShelfBay[] = [
  {
    z: -560,
    left: {
      tag: 'Smart Invoicing',
      title: 'INV-1042 • Sharma Traders',
      metric: '₹48,500',
      sub: 'Due Today • Auto-GST',
      accent: 'primary',
      icon: <FileText className="w-4 h-4" />,
    },
    right: {
      tag: 'Daily Queue',
      title: 'Morning Priority List',
      metric: '12 Calls',
      sub: '₹2.4L Total Receivable',
      accent: 'info',
      icon: <IndianRupee className="w-4 h-4" />,
    },
  },
  {
    z: -1160,
    left: {
      tag: '1-Tap WhatsApp',
      title: 'Polite Payment Nudge',
      metric: '94% Read',
      sub: 'Sent in 1 click • Zero awkwardness',
      accent: 'info',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    right: {
      tag: 'Promise Tracker',
      title: 'Committed Settlements',
      metric: '4 Today',
      sub: 'Auto-reminds at 5:00 PM',
      accent: 'attention',
      icon: <Clock className="w-4 h-4" />,
    },
  },
  {
    z: -1760,
    left: {
      tag: 'Live Cashflow',
      title: 'Weekly Recovery Pulse',
      metric: '+₹1,82,000',
      sub: 'Collected 3.2 days faster',
      accent: 'primary',
      icon: <TrendingUp className="w-4 h-4" />,
    },
    right: {
      tag: 'Overdue Shield',
      title: 'Risk & Aging Radar',
      metric: '3 Flagged',
      sub: 'Sorted by urgency',
      accent: 'danger',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
  },
  {
    z: -2360,
    left: {
      tag: 'Offline-Ready',
      title: 'Instant Local Sync',
      metric: '100% Safe',
      sub: 'Works even on weak signal',
      accent: 'info',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    right: {
      tag: 'PennyBack Flow',
      title: '2-Minute Daily Routine',
      metric: 'All Clear',
      sub: 'Step into your dashboard',
      accent: 'attention',
      icon: <Sparkles className="w-4 h-4" />,
    },
  },
];

/**
 * 3D Perspective Liquid Glass Corridor ("Scroll to Walk" Act 2).
 * Driven at 60fps via CSS variables `--walk-z`, `--look-x`, `--look-y` on its parent container.
 */
export const CorridorAisle: React.FC<CorridorAisleProps> = ({ activeStation }) => {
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
        {SHELF_BAYS.map((bay, idx) => {
          const stationIndex = idx + 1;
          const isFocused = activeStation === stationIndex;
          const leftStyle = ACCENT_STYLES[bay.left.accent];
          const rightStyle = ACCENT_STYLES[bay.right.accent];

          return (
            <div
              key={bay.z}
              className="absolute inset-0 flex items-center justify-center"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateZ(${bay.z}px)`,
              }}
            >
              {/* Left Aisle Shelf */}
              <div
                style={{
                  transform: 'translateX(clamp(-430px, -31vw, -230px)) translateY(6px) rotateY(22deg)',
                  boxShadow: isFocused
                    ? `0 20px 50px -12px ${leftStyle.glow}`
                    : `0 12px 32px -12px ${leftStyle.glow}`,
                }}
                className={`w-[220px] sm:w-[260px] rounded-2xl bg-surface/80 backdrop-blur-xl border ${leftStyle.border} p-4 sm:p-5 transition-opacity duration-500 ${
                  isFocused ? 'opacity-100' : 'opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${leftStyle.badge}`}>
                    {bay.left.icon}
                    {bay.left.tag}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${leftStyle.bar}`} />
                </div>
                <p className="text-xs font-medium text-text-secondary truncate">{bay.left.title}</p>
                <p className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight mt-1">
                  {bay.left.metric}
                </p>
                <p className="text-[11px] text-text-secondary/80 mt-1.5">{bay.left.sub}</p>
              </div>

              {/* Right Aisle Shelf */}
              <div
                style={{
                  transform: 'translateX(clamp(230px, 31vw, 430px)) translateY(-8px) rotateY(-22deg)',
                  boxShadow: isFocused
                    ? `0 20px 50px -12px ${rightStyle.glow}`
                    : `0 12px 32px -12px ${rightStyle.glow}`,
                }}
                className={`w-[220px] sm:w-[260px] rounded-2xl bg-surface/80 backdrop-blur-xl border ${rightStyle.border} p-4 sm:p-5 transition-opacity duration-500 ${
                  isFocused ? 'opacity-100' : 'opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${rightStyle.badge}`}>
                    {bay.right.icon}
                    {bay.right.tag}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${rightStyle.bar}`} />
                </div>
                <p className="text-xs font-medium text-text-secondary truncate">{bay.right.title}</p>
                <p className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight mt-1">
                  {bay.right.metric}
                </p>
                <p className="text-[11px] text-text-secondary/80 mt-1.5">{bay.right.sub}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
