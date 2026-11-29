import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sun, Moon } from 'lucide-react';
import { useStore, applyThemeToDocument } from '../store/useStore';
import { formatINR, getInvoiceStatus, getOutstanding } from '../lib/business-logic';

export const HomePage: React.FC = () => {
  const settings = useStore((s) => s.settings);
  const setTheme = useStore((s) => s.setTheme);
  const invoices = useStore((s) => s.invoices);
  const customers = useStore((s) => s.customers);

  const [showPreloader, setShowPreloader] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!showPreloader) return;
    const timer = window.setTimeout(() => setShowPreloader(false), 1800);
    return () => window.clearTimeout(timer);
  }, [showPreloader]);

  const toggleTheme = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    const next = isCurrentlyDark ? 'light' : 'dark';
    setTheme(next);
    applyThemeToDocument(next);
  };

  const liveStats = useMemo(() => {
    let totalOutstanding = 0;
    let overdueCount = 0;
    for (const inv of invoices) {
      const out = getOutstanding(inv);
      totalOutstanding += out;
      if (out > 0 && getInvoiceStatus(inv) === 'overdue') {
        overdueCount += 1;
      }
    }
    return {
      totalOutstanding,
      overdueCount,
      customerCount: customers.length,
    };
  }, [invoices, customers]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background text-text-primary flex flex-col justify-between">
      {/* 1.5s Line-Draw PB Preloader */}
      {showPreloader && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background pointer-events-none pb-preloader-overlay"
        >
          <div className="relative flex items-center justify-center w-28 h-28 pb-preloader-emblem">
            <div
              className="absolute inset-0 rounded-full blur-2xl opacity-40 pb-preloader-glow"
              style={{ background: 'radial-gradient(circle, #2563EB 0%, #2DD4BF 55%, transparent 75%)' }}
            />
            <svg
              viewBox="0 0 100 100"
              className="relative w-24 h-24 overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="pb-preloader-grad" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="55%" stopColor="#2DD4BF" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <circle
                cx="50"
                cy="50"
                r="45"
                stroke="url(#pb-preloader-grad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
                className="pb-stroke-ring"
              />
              <path
                d="M31 66V34H42.5C47.5 34 50.5 36.8 50.5 41.5C50.5 46.2 47.5 49 42.5 49H31"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pb-stroke-letter text-text-primary"
              />
              <path
                d="M56.5 66V34H67C71.5 34 74 36.5 74 40.5C74 44.2 71.5 46.5 67.5 47.2C72.2 47.8 75 50.8 75 55.5C75 61 71.5 66 66.5 66H56.5ZM56.5 47.2H67"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pb-stroke-letter text-text-primary"
              />
            </svg>
          </div>
        </div>
      )}

      {/* Quiet Ambient Dot Grid & Soft Aurora Wash */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <svg className="absolute inset-0 w-full h-full opacity-[0.22] dark:opacity-[0.12]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="minimal-dot-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1" fill="currentColor" className="text-border" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#minimal-dot-grid)" />
        </svg>

        <div
          className="absolute -top-36 left-1/4 w-[34rem] h-[34rem] rounded-full blur-3xl opacity-20 dark:opacity-25 animate-aurora-a"
          style={{ background: 'radial-gradient(circle, #2563EB 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-36 right-1/4 w-[32rem] h-[32rem] rounded-full blur-3xl opacity-15 dark:opacity-20 animate-aurora-b"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)' }}
        />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between max-w-5xl w-full mx-auto px-5 sm:px-8 py-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-card bg-gradient-to-br from-primary to-info text-text-on-primary flex items-center justify-center font-bold text-sm shadow-2xs">
            PB
          </div>
          <span className="font-semibold text-base tracking-tight text-text-primary">
            {settings.businessName ? `PennyBack` : 'PennyBack'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/today"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface/80 transition-colors focus-ring"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-btn bg-surface/75 backdrop-blur-md border border-border/80 text-text-secondary hover:text-text-primary hover:bg-surface transition-all tap-target focus-ring"
            title="Toggle light / dark theme"
            aria-label="Toggle light / dark theme"
          >
            <Sun className="w-4 h-4 dark:hidden text-attention-text" />
            <Moon className="w-4 h-4 hidden dark:inline text-primary" />
          </button>
        </div>
      </header>

      {/* Centered Minimal Hero */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 pb-10">
        <div className="max-w-xl w-full text-center animate-glide-in">
          {/* Clean Crest */}
          <div className="w-14 h-14 mx-auto mb-7 rounded-2xl bg-gradient-to-br from-primary via-info to-attention p-[1.5px] shadow-card animate-bounce-slow">
            <div className="w-full h-full rounded-[15px] bg-surface/90 backdrop-blur-xl flex items-center justify-center">
              <svg width="30" height="30" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M23 20H47M23 30H47M35 20C40 20 43.5 23.2 43.5 27.5C43.5 32 39.5 35.5 33 35.5H25L43 53"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-text-primary"
                />
              </svg>
            </div>
          </div>

          <h1 className="text-5xl sm:text-6xl font-display tracking-tight text-text-primary leading-[1.06]">
            PennyBack, <span className="italic text-info">effortlessly.</span>
          </h1>

          <p className="text-base sm:text-lg text-text-secondary mt-4 max-w-md mx-auto leading-relaxed">
            Know who to call today. Collect every rupee in 2 minutes.
          </p>

          {/* Primary Redirect CTA to Main Dashboard */}
          <div className="mt-8 flex items-center justify-center">
            <Link
              to="/today"
              className="motion-shimmer-card group inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-btn bg-primary hover:bg-primary-hover text-text-on-primary font-semibold text-base shadow-card hover:shadow-card-hover hover:-translate-y-0.5 active:scale-[0.98] transition-all focus-ring"
            >
              <span>Enter Dashboard</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Quiet Live Snapshot Strip */}
          <div className="mt-9 inline-flex items-center flex-wrap justify-center gap-x-5 gap-y-2 px-5 py-2.5 rounded-full bg-surface/70 backdrop-blur-md border border-border/70 text-xs text-text-secondary">
            <span>
              Open <strong className="text-text-primary font-semibold tabular-nums">{formatINR(liveStats.totalOutstanding)}</strong>
            </span>
            <span className="text-border">•</span>
            <span>
              Overdue{' '}
              <strong className={`font-semibold tabular-nums ${liveStats.overdueCount > 0 ? 'text-danger-text' : 'text-text-primary'}`}>
                {liveStats.overdueCount}
              </strong>
            </span>
            <span className="text-border">•</span>
            <span>
              Customers <strong className="text-text-primary font-semibold tabular-nums">{liveStats.customerCount}</strong>
            </span>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 text-center pb-6 px-4 text-xs text-text-secondary/70">
        Built for Indian B2B Distributors • Offline-ready
      </footer>
    </div>
  );
};
