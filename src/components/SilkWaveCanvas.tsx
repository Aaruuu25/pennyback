import React, { useEffect, useRef } from 'react';

/**
 * Flowing multi-strand silk ribbon wave inspired by the reference hero.
 * Renders at 60fps on canvas and falls back to a static frame for reduced motion.
 */
export const SilkWaveCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = 260;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = 260;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let phase = 0;
    const STRANDS = 22;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, 'rgba(226, 232, 240, 0.45)');
      grad.addColorStop(0.35, 'rgba(165, 180, 252, 0.35)');
      grad.addColorStop(0.7, 'rgba(192, 132, 252, 0.42)');
      grad.addColorStop(1, 'rgba(253, 186, 116, 0.55)');

      for (let s = 0; s < STRANDS; s++) {
        const t = s / (STRANDS - 1);
        const spread = (t - 0.5) * 34;
        const strandPhase = phase + t * 0.55;
        const alpha = 0.08 + (1 - Math.abs(t - 0.5) * 2) * 0.24;

        ctx.beginPath();
        for (let x = 0; x <= width; x += 14) {
          const nx = x / width;
          const wave1 = Math.sin(nx * 4.4 + strandPhase) * (32 + t * 14);
          const wave2 = Math.cos(nx * 2.1 - strandPhase * 0.7) * 18;
          const y = height * 0.52 + wave1 + wave2 + spread * Math.sin(nx * Math.PI);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = grad;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = s === Math.floor(STRANDS / 2) ? 1.6 : 1;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        phase += 0.012;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-[260px] pointer-events-none select-none"
    />
  );
};
