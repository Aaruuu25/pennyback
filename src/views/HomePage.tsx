import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Sparkles, ChevronDown } from 'lucide-react';
import { useStore } from '../store/useStore';
import { formatINR, getInvoiceStatus, getOutstanding } from '../lib/business-logic';
import { SilkWaveCanvas } from '../components/SilkWaveCanvas';
import { CorridorAisle } from '../components/CorridorAisle';
import { CorridorStoryBeats } from '../components/CorridorStoryBeats';

export const HomePage: React.FC = () => {
  const corridorRef = useRef<HTMLDivElement>(null);
  const invoices = useStore((s) => s.invoices);
  const customers = useStore((s) => s.customers);

  const [activeStation, setActiveStation] = useState(0);

  const walkRef = useRef({
    targetZ: 0,
    currentZ: 0,
    lookTargetX: 0,
    lookTargetY: 0,
    lookCurrentX: 0,
    lookCurrentY: 0,
    touchStartY: 0,
    lastStation: 0,
  });

  const jumpToStation = (stationIdx: number) => {
    const clamped = Math.max(0, Math.min(4, stationIdx));
    walkRef.current.targetZ = clamped * 600;
  };

  // 60fps "Scroll to Walk" 3D Corridor Camera & Mouse-Look Parallax
  useEffect(() => {
    const MAX_Z = 2400;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const handleWheel = (e: WheelEvent) => {
      walkRef.current.targetZ = Math.max(0, Math.min(MAX_Z, walkRef.current.targetZ + e.deltaY * 1.15));
    };

    const handleTouchStart = (e: TouchEvent) => {
      walkRef.current.touchStartY = e.touches[0]?.clientY ?? 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? walkRef.current.touchStartY;
      const deltaY = walkRef.current.touchStartY - y;
      walkRef.current.touchStartY = y;
      walkRef.current.targetZ = Math.max(0, Math.min(MAX_Z, walkRef.current.targetZ + deltaY * 2.2));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        walkRef.current.targetZ = Math.min(MAX_Z, walkRef.current.targetZ + 300);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        walkRef.current.targetZ = Math.max(0, walkRef.current.targetZ - 300);
      }
    };

    const handleLookMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      walkRef.current.lookTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
      walkRef.current.lookTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const tick = () => {
      const w = walkRef.current;
      const ease = prefersReduced ? 1 : 0.085;
      w.currentZ += (w.targetZ - w.currentZ) * ease;
      w.lookCurrentX += (w.lookTargetX - w.lookCurrentX) * 0.07;
      w.lookCurrentY += (w.lookTargetY - w.lookCurrentY) * 0.07;

      if (corridorRef.current) {
        corridorRef.current.style.setProperty('--walk-z', `${w.currentZ.toFixed(1)}px`);
        corridorRef.current.style.setProperty('--look-x', `${w.lookCurrentX.toFixed(3)}`);
        corridorRef.current.style.setProperty('--look-y', `${w.lookCurrentY.toFixed(3)}`);
      }

      const station = Math.max(0, Math.min(4, Math.round(w.currentZ / 600)));
      if (station !== w.lastStation) {
        w.lastStation = station;
        setActiveStation(station);
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointermove', handleLookMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointermove', handleLookMove);
    };
  }, []);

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
    <div
      ref={corridorRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#04050A] text-white flex flex-col justify-between selection:bg-indigo-500/30 selection:text-white"
    >
      {/* Reference-Matched Electric Cyan -> Indigo -> Magenta -> Warm Coral Right-Side Gradient */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-32 -right-24 w-[46rem] h-[42rem] rounded-full blur-[120px] opacity-80"
          style={{
            background:
              'radial-gradient(circle at 60% 35%, rgba(14, 165, 233, 0.85) 0%, rgba(56, 189, 248, 0.45) 35%, transparent 72%)',
          }}
        />
        <div
          className="absolute top-1/4 -right-20 w-[44rem] h-[44rem] rounded-full blur-[130px] opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(99, 102, 241, 0.72) 0%, rgba(139, 92, 246, 0.42) 45%, transparent 72%)',
          }}
        />
        <div
          className="absolute -bottom-36 right-12 w-[42rem] h-[36rem] rounded-full blur-[120px] opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(225, 29, 72, 0.7) 0%, rgba(190, 24, 93, 0.35) 45%, transparent 72%)',
          }}
        />
        <div
          className="absolute -bottom-24 -right-16 w-[28rem] h-[24rem] rounded-full blur-[95px] opacity-85"
          style={{
            background:
              'radial-gradient(circle, rgba(253, 186, 116, 0.9) 0%, rgba(251, 146, 60, 0.5) 40%, transparent 72%)',
          }}
        />
      </div>

      {/* 3D Perspective Aisle of Flowing Live Stats */}
      <CorridorAisle activeStation={activeStation} />

      {/* Kinetic Typography Story Beats & End-of-Aisle Portal */}
      <CorridorStoryBeats activeStation={activeStation} />

      {/* Top Navigation Bar */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group focus:outline-none">
          <div className="w-8 h-8 rounded-lg bg-white text-[#04050A] flex items-center justify-center font-bold text-sm shadow-md group-hover:scale-105 transition-transform">
            PB
          </div>
          <span className="font-semibold text-base tracking-tight text-white/95">PennyBack</span>
        </Link>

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

      {/* Main Hero & Flowing Ribbon Wave (visible at Entrance station 0) */}
      <main
        className={`relative z-20 flex-1 flex flex-col items-center justify-center pt-4 pb-4 transition-all duration-500 ${
          activeStation === 0
            ? 'opacity-100 scale-100'
            : 'opacity-0 scale-95 pointer-events-none'
        }`}
      >
        <div className="max-w-3xl mx-auto px-5 text-center animate-glide-in">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-md text-[11px] font-medium text-white/85 mb-5">
            <Star className="w-3 h-3 text-sky-300 fill-sky-300/30" />
            <span>Built for Indian B2B Distributors • Offline-ready</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.08]">
            Collect Every{' '}
            <span className="bg-gradient-to-r from-[#60A5FA] via-[#A855F7] to-[#F472B6] bg-clip-text text-transparent">
              Rupee
            </span>{' '}
            Today
          </h1>

          <p className="mt-4 text-sm sm:text-base text-white/70 max-w-xl mx-auto leading-relaxed">
            Know who to call first, send polite 1-tap WhatsApp nudges, and track every payment promise in 2 minutes.
          </p>

          <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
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

      {/* Bottom 3D Aisle Walk Progress Dots & Capability Pills */}
      <footer className="relative z-20 max-w-4xl mx-auto px-5 pb-6 pt-2 flex flex-col items-center gap-3 text-center">
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/15 shadow-xs">
          {['Entrance', 'Invoicing', 'WhatsApp', 'Cashflow', 'Ready'].map((label, idx) => {
            const isActive = activeStation === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => jumpToStation(idx)}
                aria-label={`Walk to ${label}`}
                title={label}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-7 bg-gradient-to-r from-[#60A5FA] to-[#A855F7] shadow-[0_0_12px_rgba(99,102,241,0.7)]'
                    : 'w-2.5 bg-white/25 hover:bg-white/50'
                }`}
              />
            );
          })}
          {activeStation > 0 && (
            <Link
              to="/today"
              className="ml-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[#04050A] text-[11px] font-semibold hover:bg-white/90 transition-colors"
            >
              <span>Enter</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-white/60">
          <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
          <span>
            {activeStation === 0
              ? 'Scroll or tap dots to walk the 3D aisle'
              : activeStation === 4
              ? 'End of aisle • Tap Enter or scroll back'
              : `Station ${activeStation + 1} of 5 • Keep scrolling`}
          </span>
        </div>

        <div className="hidden sm:flex items-center justify-center gap-2.5 flex-wrap">
          {['2-Min Queue', '1-Tap WhatsApp', 'Promise Tracker', 'Ageing Radar', 'Offline Ready'].map((item) => (
            <span
              key={item}
              className="px-3.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 backdrop-blur-md text-[11px] font-medium text-white/60"
            >
              {item}
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
};
