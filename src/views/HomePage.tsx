import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sun, Moon, Sparkles, Zap, MessageSquare, ShieldCheck } from 'lucide-react';
import { useStore, applyThemeToDocument } from '../store/useStore';

const BRAND_COLORS = ['#2563EB', '#2DD4BF', '#F59E0B', '#FB7185', '#60A5FA'];

interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  isBurst?: boolean;
  life?: number;
}

export const HomePage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const settings = useStore((s) => s.settings);
  const setTheme = useStore((s) => s.setTheme);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [crestOffset, setCrestOffset] = useState({ x: 0, y: 0 });
  const [isDraggingCrest, setIsDraggingCrest] = useState(false);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingCrest || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 7, ry: px * 7 });
  };

  const handleCardPointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const handleCrestPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragOriginRef.current = { x: e.clientX - crestOffset.x, y: e.clientY - crestOffset.y };
    setIsDraggingCrest(true);
  };

  const handleCrestPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingCrest || !dragOriginRef.current) return;
    e.stopPropagation();
    const nx = Math.max(-140, Math.min(140, e.clientX - dragOriginRef.current.x));
    const ny = Math.max(-120, Math.min(120, e.clientY - dragOriginRef.current.y));
    setCrestOffset({ x: nx, y: ny });
  };

  const handleCrestPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingCrest) return;
    e.stopPropagation();
    setIsDraggingCrest(false);
    dragOriginRef.current = null;
    setCrestOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    applyThemeToDocument(settings.theme || 'system');
  }, [settings.theme]);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'light' : 'dark');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Floating ambient brand orbs
    const orbCount = Math.min(30, Math.max(16, Math.floor((width * height) / 42000)));
    const orbs: Orb[] = Array.from({ length: orbCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8,
      r: 6 + Math.random() * 14,
      color: BRAND_COLORS[i % BRAND_COLORS.length],
      alpha: 0.45 + Math.random() * 0.35,
    }));

    // Rolling hero ball state
    const roller = {
      x: -40,
      y: height * 0.5,
      r: 19,
      angle: 0,
      speed: 3.4,
      trail: [] as { x: number; y: number; r: number; alpha: number }[],
    };

    const mouse = { x: -9999, y: -9999, active: false };

    const handlePointerMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const handlePointerLeave = () => {
      mouse.active = false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('a, button')) return;

      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
        const speed = 2.5 + Math.random() * 4.5;
        orbs.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          r: 4 + Math.random() * 7,
          color: BRAND_COLORS[Math.floor(Math.random() * BRAND_COLORS.length)],
          alpha: 0.9,
          isBurst: true,
          life: 1.0,
        });
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('pointerdown', handlePointerDown);

    let animId = 0;
    let tick = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.025;

      const trackBaseY = height * 0.79;
      const waveAmp = Math.min(48, height * 0.07);
      const getWaveY = (x: number) =>
        trackBaseY + Math.sin(x * 0.008 + tick * 0.7) * waveAmp;

      // Subtle curved guide ribbon
      ctx.beginPath();
      for (let x = 0; x <= width; x += 16) {
        const y = getWaveY(x);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(125, 122, 188, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (!prefersReduced) {
        roller.x += roller.speed;
        roller.y = getWaveY(roller.x) - roller.r;
        roller.angle += roller.speed / roller.r;

        if (roller.x > width + 50) {
          roller.x = -50;
          roller.trail = [];
        }

        roller.trail.push({ x: roller.x, y: roller.y, r: roller.r, alpha: 0.4 });
        if (roller.trail.length > 24) roller.trail.shift();
      } else {
        roller.x = width * 0.5;
        roller.y = getWaveY(roller.x) - roller.r;
      }

      // Subtle constellation lines between nearby ambient orbs
      for (let i = 0; i < orbs.length; i++) {
        if (orbs[i].isBurst) continue;
        for (let j = i + 1; j < orbs.length; j++) {
          if (orbs[j].isBurst) continue;
          const dist = Math.hypot(orbs[i].x - orbs[j].x, orbs[i].y - orbs[j].y);
          if (dist < 135) {
            ctx.save();
            ctx.globalAlpha = ((135 - dist) / 135) * 0.16;
            ctx.strokeStyle = '#2DD4BF';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(orbs[i].x, orbs[i].y);
            ctx.lineTo(orbs[j].x, orbs[j].y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Update & draw floating + burst orbs
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];

        if (!prefersReduced) {
          if (o.isBurst) {
            o.vy += 0.14;
            o.life = (o.life ?? 1) - 0.015;
            if (o.life <= 0) {
              orbs.splice(i, 1);
              continue;
            }
          }

          if (mouse.active) {
            const dx = o.x - mouse.x;
            const dy = o.y - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 130 && dist > 1) {
              const force = (130 - dist) / 130;
              o.vx += (dx / dist) * force * 0.45;
              o.vy += (dy / dist) * force * 0.45;
            }
          }

          const rdx = o.x - roller.x;
          const rdy = o.y - roller.y;
          const rdist = Math.hypot(rdx, rdy);
          if (rdist < 75 && rdist > 1) {
            const push = (75 - rdist) / 75;
            o.vx += (rdx / rdist) * push * 1.4;
            o.vy -= push * 2.2;
          }

          o.x += o.vx;
          o.y += o.vy;

          if (!o.isBurst) {
            o.vx *= 0.985;
            o.vy *= 0.985;
            if (Math.hypot(o.vx, o.vy) < 0.35) {
              o.vx += (Math.random() - 0.5) * 0.12;
              o.vy += (Math.random() - 0.5) * 0.12;
            }

            if (o.x < -o.r) o.x = width + o.r;
            if (o.x > width + o.r) o.x = -o.r;
            if (o.y < -o.r) o.y = height + o.r;
            if (o.y > height + o.r) o.y = -o.r;
          } else {
            if (o.y > height - o.r) {
              o.y = height - o.r;
              o.vy *= -0.65;
            }
          }
        }

        ctx.save();
        ctx.globalAlpha = o.isBurst ? Math.max(0, o.life ?? 1) * o.alpha : o.alpha;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fillStyle = o.color;
        ctx.fill();
        // Glossy inner highlight dot on larger orbs
        if (o.r > 10) {
          ctx.beginPath();
          ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw rolling ball comet trail
      for (let i = 0; i < roller.trail.length; i++) {
        const t = roller.trail[i];
        const ratio = (i + 1) / roller.trail.length;
        ctx.save();
        ctx.globalAlpha = ratio * 0.28;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * ratio * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = '#2DD4BF';
        ctx.fill();
        ctx.restore();
      }

      // Draw glossy rolling prism ball with rotating highlight
      ctx.save();
      ctx.translate(roller.x, roller.y);
      ctx.rotate(roller.angle);

      ctx.shadowColor = '#2DD4BF';
      ctx.shadowBlur = 22;

      const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, roller.r);
      grad.addColorStop(0, '#2DD4BF');
      grad.addColorStop(0.55, '#2563EB');
      grad.addColorStop(1, '#090B10');

      ctx.beginPath();
      ctx.arc(0, 0, roller.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(roller.r * 0.45, 0, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#FBBF24';
      ctx.fill();

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background text-text-primary flex flex-col justify-between select-none">
      {/* Subtle Ambient SVG Dot Grid & Glowing Aurora Mesh */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <svg className="absolute inset-0 w-full h-full opacity-[0.28] dark:opacity-[0.16]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="dot-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="currentColor" className="text-border" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dot-grid)" />
        </svg>

        <div
          className="absolute -top-28 -left-28 w-[30rem] h-[30rem] rounded-full blur-3xl opacity-25 dark:opacity-35 animate-aurora-a"
          style={{ background: 'radial-gradient(circle, #2563EB 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-[32rem] h-[32rem] rounded-full blur-3xl opacity-25 dark:opacity-30 animate-aurora-b"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[26rem] h-[26rem] rounded-full blur-3xl opacity-15 dark:opacity-20 animate-aurora-a"
          style={{ background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)' }}
        />
      </div>

      {/* Interactive Physics & Rolling Orb Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-card bg-gradient-to-br from-primary to-info text-text-on-primary flex items-center justify-center font-bold text-base shadow-xs">
            PB
          </div>
          <span className="font-bold text-lg tracking-tight text-text-primary">PennyBack</span>
        </div>

        <div className="flex items-center">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-btn bg-surface/80 backdrop-blur-md border border-border text-text-secondary hover:text-text-primary hover:bg-surface shadow-2xs transition-all tap-target focus-ring"
            title="Toggle light / dark theme"
            aria-label="Toggle light / dark theme"
          >
            <Sun className="w-4 h-4 dark:hidden text-attention-text" />
            <Moon className="w-4 h-4 hidden dark:inline text-primary" />
          </button>
        </div>
      </header>

      {/* Simple, Centered Interactive 3D Liquid Glass Hero Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 pb-16">
        <div
          ref={cardRef}
          onPointerMove={handleCardPointerMove}
          onPointerLeave={handleCardPointerLeave}
          style={{
            transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' : 'transform 0.08s ease-out',
          }}
          className="bg-surface backdrop-blur-xl border border-border rounded-2xl p-8 sm:p-10 max-w-md w-full text-center shadow-subtle animate-glide-in will-change-transform"
        >
          {/* Moveable / Draggable Rupee-Sparkle Crest */}
          <div
            onPointerDown={handleCrestPointerDown}
            onPointerMove={handleCrestPointerMove}
            onPointerUp={handleCrestPointerUp}
            onPointerCancel={handleCrestPointerUp}
            title="Drag me!"
            style={{
              transform: `translate3d(${crestOffset.x}px, ${crestOffset.y}px, 0) scale(${isDraggingCrest ? 1.1 : 1})`,
              transition: isDraggingCrest
                ? 'none'
                : 'transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1)',
              touchAction: 'none',
            }}
            className={`relative w-18 h-18 mx-auto mb-5 flex items-center justify-center z-20 ${
              isDraggingCrest ? 'cursor-grabbing' : 'cursor-grab animate-bounce-slow'
            }`}
          >
            <svg width="72" height="72" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-sm">
              <defs>
                <linearGradient id="crestGrad" x1="0" y1="0" x2="72" y2="72" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="55%" stopColor="#2DD4BF" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <rect x="6" y="6" width="60" height="60" rx="18" fill="url(#crestGrad)" />
              <circle cx="56" cy="16" r="5" fill="#FFFFFF" fillOpacity="0.9" />
              <path
                d="M27 25H44M27 32H44M36 25C39.5 25 42 27.2 42 30.2C42 33.4 39.2 35.8 34.5 35.8H29L41.5 48"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h1 className="text-4xl sm:text-5xl font-display tracking-tight text-text-primary leading-[1.08]">
            PennyBack, <span className="italic text-info">effortlessly.</span>
          </h1>

          <p className="text-sm sm:text-base text-text-secondary mt-2 leading-relaxed">
            Know who to call today. In 2 minutes.
          </p>

          {/* 3 Visual Micro-Pills */}
          <div className="flex items-center justify-center gap-2 flex-wrap mt-5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft text-primary text-[11px] font-semibold">
              <Zap className="w-3 h-3" />
              <span>2-Min Queue</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-soft text-success-text text-[11px] font-semibold">
              <MessageSquare className="w-3 h-3" />
              <span>1-Tap WhatsApp</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-info-soft text-info-text text-[11px] font-semibold">
              <ShieldCheck className="w-3 h-3" />
              <span>Offline Ready</span>
            </span>
          </div>

          <div className="mt-7">
            <Link
              to="/today"
              className="group w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-btn bg-primary hover:bg-primary-hover text-text-on-primary font-semibold text-base shadow-card hover:shadow-card-hover active:scale-[0.98] transition-all focus-ring"
            >
              <span>Enter PennyBack</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <p className="mt-5 text-[11px] text-text-secondary/80 flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Drag the crest, move cursor, or tap anywhere to play</span>
          </p>
        </div>
      </main>

      {/* Subtle Bottom Space */}
      <footer className="relative z-10 text-center pb-5 text-[11px] text-text-secondary/70">
        Built for Indian B2B Distributors • Offline-ready
      </footer>
    </div>
  );
};
