import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Sparkles } from 'lucide-react';
import { useStore } from '../store/useStore';
import { formatINR, getInvoiceStatus, getOutstanding } from '../lib/business-logic';
import { SilkWaveCanvas } from '../components/SilkWaveCanvas';

export const HomePage: React.FC = () => {
  const invoices = useStore((s) => s.invoices);
  const customers = useStore((s) => s.customers);

  const stats = useMemo(() => {
    let totalOutstanding = 0;
    let totalBilled = 0;
    let totalCollected = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
      const out = getOutstanding(inv);
      totalOutstanding += out;
      totalBilled += inv.amount;
      totalCollected += inv.amountPaid || 0;
      if (out > 0 && getInvoiceStatus(inv) === 'overdue') {
        overdueCount += 1;
      }
    }

    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;

    return {
      totalOutstanding,
      overdueCount,
      collectionRate,
      customerCount: customers.length,
    };
  }, [invoices, customers]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#04050A] text-white flex flex-col justify-between selection:bg-indigo-500/30 selection:text-white">
      {/* Reference-Matched Electric Cyan -> Indigo -> Magenta -> Warm Coral Right-Side Gradient */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Top-right Electric Cyan / Sky */}
        <div
          className="absolute -top-32 -right-24 w-[46rem] h-[42rem] rounded-full blur-[120px] opacity-80"
          style={{
            background:
              'radial-gradient(circle at 60% 35%, rgba(14, 165, 233, 0.85) 0%, rgba(56, 189, 248, 0.45) 35%, transparent 72%)',
          }}
        />
        {/* Mid-right Royal Blue / Violet */}
        <div
          className="absolute top-1/4 -right-20 w-[44rem] h-[44rem] rounded-full blur-[130px] opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(99, 102, 241, 0.72) 0%, rgba(139, 92, 246, 0.42) 45%, transparent 72%)',
          }}
        />
        {/* Bottom-right Rose Magenta */}
        <div
          className="absolute -bottom-36 right-12 w-[42rem] h-[36rem] rounded-full blur-[120px] opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(225, 29, 72, 0.7) 0%, rgba(190, 24, 93, 0.35) 45%, transparent 72%)',
          }}
        />
        {/* Bottom-right Corner Warm Peach / Coral Highlight */}
        <div
          className="absolute -bottom-24 -right-16 w-[28rem] h-[24rem] rounded-full blur-[95px] opacity-85"
          style={{
            background:
              'radial-gradient(circle, rgba(253, 186, 116, 0.9) 0%, rgba(251, 146, 60, 0.5) 40%, transparent 72%)',
          }}
        />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-4">
        {/* Left Brand Mark */}
        <Link to="/" className="flex items-center gap-2.5 group focus:outline-none">
          <div className="w-8 h-8 rounded-lg bg-white text-[#04050A] flex items-center justify-center font-bold text-sm shadow-md group-hover:scale-105 transition-transform">
            PB
          </div>
          <span className="font-semibold text-base tracking-tight text-white/95">PennyBack</span>
        </Link>

        {/* Center Minimal Nav Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs font-medium text-white/70">
          <Link to="/today" className="hover:text-white transition-colors">
            Today
          </Link>
          <Link to="/invoices" className="hover:text-white transition-colors">
            Invoices
          </Link>
          <Link to="/customers" className="hover:text-white transition-colors">
            Customers
          </Link>
          <Link to="/reports" className="hover:text-white transition-colors">
            Reports
          </Link>
          <Link to="/settings" className="hover:text-white transition-colors">
            Settings
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <Link
            to="/today"
            className="hidden sm:inline-block text-xs font-medium text-white/80 hover:text-white transition-colors"
          >
            Open App
          </Link>
          <Link
            to="/today"
            className="px-4 py-2 rounded-lg bg-white text-[#04050A] hover:bg-white/90 font-semibold text-xs shadow-lg transition-all active:scale-[0.98]"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Main Hero & Flowing Ribbon Wave */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center pt-6 pb-8">
        <div className="max-w-3xl mx-auto px-5 text-center animate-glide-in">
          {/* Top Glassy Pill */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-md text-[11px] font-medium text-white/85 mb-6">
            <Star className="w-3 h-3 text-sky-300 fill-sky-300/30" />
            <span>Built for Indian B2B Distributors • Offline-ready</span>
          </div>

          {/* Bold Reference-Style Headline with Gradient Accent Word */}
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.08]">
            Collect Every{' '}
            <span className="bg-gradient-to-r from-[#60A5FA] via-[#A855F7] to-[#F472B6] bg-clip-text text-transparent">
              Rupee
            </span>{' '}
            Today
          </h1>

          {/* Clean 2-Line Subheadline */}
          <p className="mt-4 text-sm sm:text-base text-white/70 max-w-xl mx-auto leading-relaxed">
            Know who to call first, send polite 1-tap WhatsApp nudges, and track every payment promise in 2 minutes.
          </p>

          {/* Dual CTA Buttons */}
          <div className="mt-7 flex items-center justify-center gap-3 flex-wrap">
            <Link
              to="/today"
              className="group inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#9333EA] hover:brightness-110 text-white font-semibold text-xs sm:text-sm shadow-[0_10px_30px_-8px_rgba(99,102,241,0.65)] transition-all active:scale-[0.98]"
            >
              <span>Enter Dashboard</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <Link
              to="/reports"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 backdrop-blur-md text-white/90 font-semibold text-xs sm:text-sm transition-all active:scale-[0.98]"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>View Reports</span>
            </Link>
          </div>
        </div>

        {/* Flowing Silky Multi-Strand Wave */}
        <div className="w-full -mt-4 -mb-6">
          <SilkWaveCanvas />
        </div>

        {/* 3 Bold Live Stats Below Wave */}
        <div className="relative z-10 max-w-2xl mx-auto px-5 w-full">
          <div className="grid grid-cols-3 gap-4 sm:gap-8 text-center">
            <div>
              <div className="text-xl sm:text-2xl font-bold text-white tabular-nums tracking-tight">
                {formatINR(stats.totalOutstanding)}
              </div>
              <div className="text-[11px] text-white/55 mt-0.5">Open Credit</div>
            </div>

            <div>
              <div className="text-xl sm:text-2xl font-bold text-white tabular-nums tracking-tight">
                {stats.collectionRate}%
              </div>
              <div className="text-[11px] text-white/55 mt-0.5">Recovery Rate</div>
            </div>

            <div>
              <div className="text-xl sm:text-2xl font-bold text-white tabular-nums tracking-tight">
                {stats.customerCount > 0 ? stats.customerCount : '2 Min'}
              </div>
              <div className="text-[11px] text-white/55 mt-0.5">
                {stats.customerCount > 0 ? 'Active Parties' : 'Daily Queue'}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom 5 Glassy Capability Pills */}
      <footer className="relative z-10 max-w-4xl mx-auto px-5 pb-8 pt-2 text-center">
        <p className="text-[11px] text-white/45 mb-3">Everything you need for daily collections</p>
        <div className="flex items-center justify-center gap-2.5 flex-wrap">
          {['2-Min Queue', '1-Tap WhatsApp', 'Promise Tracker', 'Ageing Radar', 'Offline Ready'].map((item) => (
            <span
              key={item}
              className="px-4 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 backdrop-blur-md text-[11px] font-medium text-white/65 hover:text-white/90 hover:border-white/20 transition-colors"
            >
              {item}
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
};
