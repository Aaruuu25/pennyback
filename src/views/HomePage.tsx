import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sun, Moon, Sparkles, Zap, MessageSquare, ShieldCheck, ChevronDown } from 'lucide-react';
import { useStore, applyThemeToDocument } from '../store/useStore';
import { CorridorAisle } from '../components/CorridorAisle';
import { CorridorStoryBeats } from '../components/CorridorStoryBeats';

const BRAND_COLORS = ['#2563EB', '#2DD4BF', '#F59E0B', '#FB7185', '#60A5FA'];
const SNAP_RADIUS = 44;
const NEAR_RADIUS = 72;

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
  const corridorRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<HTMLDivElement>(null);
  const crestRef = useRef<HTMLDivElement>(null);
  const spawnBurstRef = useRef<((x: number, y: number, count?: number) => void) | null>(null);

  const settings = useStore((s) => s.settings);
  const setTheme = useStore((s) => s.setTheme);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [crestMode, setCrestMode] = useState<'docked' | 'falling' | 'dragging'>('docked');
  const [isNearSocket, setIsNearSocket] = useState(false);
  const [justSnapped, setJustSnapped] = useState(false);
  const [activeStation, setActiveStation] = useState(0);
  const [showPreloader, setShowPreloader] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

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

  useEffect(() => {
    if (!showPreloader) return;
    const timer = window.setTimeout(() => setShowPreloader(false), 1800);
    return () => window.clearTimeout(timer);
  }, [showPreloader]);

  // 60fps physics state for the Rupee-Sparkle Crest
  const physicsRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    mode: 'docked' as 'docked' | 'falling' | 'dragging',
    dragOffsetX: 0,
    dragOffsetY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    pointerMoved: false,
    startPointerX: 0,
    startPointerY: 0,
  });

  useEffect(() => {
    applyThemeToDocument(settings.theme || 'system');
  }, [settings.theme]);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'light' : 'dark');
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (physicsRef.current.mode === 'dragging' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 6, ry: px * 6 });
  };

  const handleCardPointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  // Crest physics loop (gravity, floor & wall bounces)
  useEffect(() => {
    let rafId = 0;

    const step = () => {
      const p = physicsRef.current;
      const el = crestRef.current;
      const socket = socketRef.current;

      if (el && socket && p.mode === 'falling') {
        const sRect = socket.getBoundingClientRect();
        const centerX = sRect.left + sRect.width / 2;
        const centerY = sRect.top + sRect.height / 2;

        const minX = -centerX + 38;
        const maxX = window.innerWidth - centerX - 38;
        const minY = -centerY + 38;
        const maxY = window.innerHeight - centerY - 40;

        // Gravity & air drag
        p.vy += 0.58;
        p.vx *= 0.992;
        p.angVel *= 0.985;

        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.angVel;

        // Floor bounce
        if (p.y >= maxY) {
          p.y = maxY;
          if (Math.abs(p.vy) > 1.8) {
            p.vy = -p.vy * 0.58;
            p.vx *= 0.88;
            p.angVel = p.vx * 2.2;
          } else {
            p.vy = 0;
            p.vx *= 0.92;
            p.angVel *= 0.85;
          }
        } else if (p.y <= minY) {
          p.y = minY;
          p.vy = -p.vy * 0.55;
        }

        // Side wall bounces
        if (p.x >= maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx) * 0.65;
          p.angVel = -p.angVel * 0.8;
        } else if (p.x <= minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx) * 0.65;
          p.angVel = -p.angVel * 0.8;
        }

        el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.angle}deg)`;
      } else if (el && p.mode === 'docked') {
        el.style.transform = `translate3d(0px, 0px, 0) rotate(0deg)`;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCrestPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    const p = physicsRef.current;
    p.startPointerX = e.clientX;
    p.startPointerY = e.clientY;
    p.lastPointerX = e.clientX;
    p.lastPointerY = e.clientY;
    p.pointerMoved = false;

    p.dragOffsetX = e.clientX - p.x;
    p.dragOffsetY = e.clientY - p.y;
    setTilt({ rx: 0, ry: 0 });

    p.mode = 'dragging';
    p.vx = 0;
    p.vy = 0;
    p.angVel = 0;
    setCrestMode('dragging');
  };

  const handleCrestPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (p.mode !== 'dragging' || !crestRef.current) return;
    e.stopPropagation();

    const movedDist = Math.hypot(e.clientX - p.startPointerX, e.clientY - p.startPointerY);
    if (movedDist > 4) p.pointerMoved = true;

    const dx = e.clientX - p.lastPointerX;
    const dy = e.clientY - p.lastPointerY;
    p.vx = dx * 0.85;
    p.vy = dy * 0.85;
    p.angVel = dx * 0.6;
    p.lastPointerX = e.clientX;
    p.lastPointerY = e.clientY;

    if (p.pointerMoved) {
      p.x = e.clientX - p.dragOffsetX;
      p.y = e.clientY - p.dragOffsetY;
      p.angle = Math.max(-25, Math.min(25, dx * 1.4));

      const distFromHome = Math.hypot(p.x, p.y);
      setIsNearSocket(distFromHome <= NEAR_RADIUS);

      crestRef.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.angle}deg) scale(1.08)`;
    }
  };

  const handleCrestPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (p.mode !== 'dragging') return;
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture was already released
    }

    const distFromHome = Math.hypot(p.x, p.y);

    // If they tapped it without dragging (or barely moved it while docked), knock it off with gravity!
    if (!p.pointerMoved && distFromHome < 10) {
      p.mode = 'falling';
      p.vx = (Math.random() - 0.5) * 7;
      p.vy = -4.5;
      p.angVel = (Math.random() - 0.5) * 12;
      setCrestMode('falling');
      setIsNearSocket(false);
      return;
    }

    // If dropped inside the exact socket radius -> Magnetic Snap back into place!
    if (distFromHome <= SNAP_RADIUS) {
      p.x = 0;
      p.y = 0;
      p.vx = 0;
      p.vy = 0;
      p.angle = 0;
      p.angVel = 0;
      p.mode = 'docked';
      setCrestMode('docked');
      setIsNearSocket(false);
      setJustSnapped(true);
      setTimeout(() => setJustSnapped(false), 550);

      // Trigger celebration prism burst at the socket!
      if (socketRef.current && spawnBurstRef.current) {
        const rect = socketRef.current.getBoundingClientRect();
        spawnBurstRef.current(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
      }
    } else {
      // Dropped outside the radius -> Gravity takes over and it falls!
      p.mode = 'falling';
      setCrestMode('falling');
      setIsNearSocket(false);
    }
  };

  // Background Rolling Orb & Celebration Particle Canvas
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

    spawnBurstRef.current = (bx: number, by: number, count = 12) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 2.8 + Math.random() * 5;
        orbs.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.2,
          r: 4 + Math.random() * 7,
          color: BRAND_COLORS[Math.floor(Math.random() * BRAND_COLORS.length)],
          alpha: 0.95,
          isBurst: true,
          life: 1.0,
        });
      }
    };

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
      if (target && target.closest('a, button, [data-crest]')) return;
      spawnBurstRef.current?.(e.clientX, e.clientY, 12);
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
        if (o.r > 10) {
          ctx.beginPath();
          ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fill();
        }
        ctx.restore();
      }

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

  // 60fps "Scroll to Walk" 3D Corridor Camera & Mouse-Look Parallax
  useEffect(() => {
    const MAX_Z = 2400;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const handleWheel = (e: WheelEvent) => {
      if (physicsRef.current.mode === 'dragging') return;
      walkRef.current.targetZ = Math.max(0, Math.min(MAX_Z, walkRef.current.targetZ + e.deltaY * 1.15));
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (physicsRef.current.mode === 'dragging') return;
      walkRef.current.touchStartY = e.touches[0]?.clientY ?? 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (physicsRef.current.mode === 'dragging') return;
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

  return (
    <div
      ref={corridorRef}
      className="relative min-h-screen w-full overflow-hidden bg-background text-text-primary flex flex-col justify-between select-none"
    >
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
              {/* Outer circular crest */}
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
              {/* Monogram P */}
              <path
                d="M31 66V34H42.5C47.5 34 50.5 36.8 50.5 41.5C50.5 46.2 47.5 49 42.5 49H31"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pb-stroke-letter text-text-primary"
              />
              {/* Monogram B */}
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

      {/* Subtle Ambient SVG Dot Grid & Drifting Aurora Mesh */}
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

      {/* Act 2: "Scroll to Walk" 3D Perspective Liquid Glass Aisle */}
      <CorridorAisle activeStation={activeStation} />

      {/* Act 3: Kinetic Typography Story Beats & End-of-Aisle Portal */}
      <CorridorStoryBeats activeStation={activeStation} />

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-card bg-gradient-to-br from-primary to-info text-text-on-primary flex items-center justify-center font-bold text-base shadow-xs">
            PB
          </div>
          <span className="font-bold text-lg tracking-tight text-text-primary">PennyBack</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/today"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-surface/80 backdrop-blur-md border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface shadow-2xs transition-all focus-ring"
          >
            <span>Skip to App</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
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

      {/* Simple, Centered Interactive 3D Liquid Glass Hero Card (visible at Entrance station 0) */}
      <main
        className={`relative z-30 flex-1 flex items-center justify-center px-4 pb-16 transition-all duration-500 ${
          activeStation === 0
            ? 'opacity-100 scale-100'
            : 'opacity-0 scale-95 pointer-events-none'
        }`}
      >
        <div
          ref={cardRef}
          onPointerMove={handleCardPointerMove}
          onPointerLeave={handleCardPointerLeave}
          style={{
            transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' : 'transform 0.08s ease-out',
          }}
          className="relative bg-surface backdrop-blur-xl border border-border rounded-2xl p-8 sm:p-10 max-w-md w-full text-center shadow-subtle animate-glide-in will-change-transform"
        >
          {/* Exact-Radius Socket + Gravity-Enabled Moveable Crest */}
          <div
            ref={socketRef}
            className="relative w-[72px] h-[72px] mx-auto mb-5 flex items-center justify-center"
          >
            {/* Target Socket Ring (lights up when crest is detached or dragged near) */}
            <div
              className={`absolute inset-0 rounded-[20px] border-2 border-dashed transition-all duration-300 flex items-center justify-center ${
                crestMode === 'docked'
                  ? 'border-transparent scale-95 opacity-0'
                  : isNearSocket
                  ? 'border-info bg-info/15 scale-110 opacity-100 shadow-[0_0_24px_rgba(45,212,191,0.45)]'
                  : 'border-primary/45 bg-primary-soft/40 scale-100 opacity-100 animate-pulse'
              }`}
            >
              {crestMode !== 'docked' && (
                <span className="text-[9px] font-bold uppercase tracking-wider text-text-secondary">
                  {isNearSocket ? 'Drop!' : 'Socket'}
                </span>
              )}
            </div>

            {/* The Gravity-Physics Rupee-Sparkle Crest */}
            <div
              ref={crestRef}
              data-crest="true"
              onPointerDown={handleCrestPointerDown}
              onPointerMove={handleCrestPointerMove}
              onPointerUp={handleCrestPointerUp}
              onPointerCancel={handleCrestPointerUp}
              title={crestMode === 'docked' ? 'Tap or drag me — I have gravity!' : 'Drag me back into the socket!'}
              style={{ touchAction: 'none' }}
              className={`relative z-40 w-[72px] h-[72px] flex items-center justify-center will-change-transform ${
                crestMode === 'dragging'
                  ? 'cursor-grabbing'
                  : crestMode === 'falling'
                  ? 'cursor-grab'
                  : justSnapped
                  ? 'cursor-grab scale-110 transition-transform duration-300'
                  : 'cursor-grab animate-bounce-slow hover:scale-105 transition-transform'
              }`}
            >
              <svg width="72" height="72" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-md pointer-events-none">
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
            <span>
              {crestMode === 'docked'
                ? 'Tap the badge above to drop it — then put it back!'
                : 'Grab the badge and drop it back into its glowing socket!'}
            </span>
          </p>
        </div>
      </main>

      {/* Corridor Walk Progress Dots & Quick Actions */}
      <footer className="relative z-20 flex flex-col items-center gap-2.5 pb-5 px-4 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface/80 backdrop-blur-xl border border-border shadow-xs">
          {['Entrance', 'Invoicing', 'WhatsApp', 'Cashflow', 'Ready'].map((label, idx) => {
            const isActive = activeStation === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => jumpToStation(idx)}
                aria-label={`Walk to ${label}`}
                title={label}
                className={`h-2.5 rounded-full transition-all duration-300 focus-ring ${
                  isActive
                    ? 'w-7 bg-primary shadow-[0_0_10px_rgba(37,99,235,0.5)]'
                    : 'w-2.5 bg-border hover:bg-text-secondary/60'
                }`}
              />
            );
          })}
          {activeStation > 0 && (
            <Link
              to="/today"
              className="ml-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-text-on-primary text-[11px] font-semibold hover:bg-primary-hover transition-colors"
            >
              <span>Enter</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-text-secondary/75">
          <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
          <span>
            {activeStation === 0
              ? 'Scroll or tap dots to walk the 3D aisle'
              : activeStation === 4
              ? 'End of aisle • Tap Enter or scroll back'
              : `Station ${activeStation + 1} of 5 • Keep scrolling`}
          </span>
        </div>
      </footer>
    </div>
  );
};
