import React, { useEffect, useRef, useState } from 'react';
import { formatINR } from '../../lib/business-logic';

interface MotionNumberProps {
  value: number;
  format?: 'inr' | 'number' | 'percent';
  duration?: number;
  className?: string;
}

/**
 * 60fps cubic-ease-out animated numeric counter for KPIs, currency, and percentages.
 * Respects `prefers-reduced-motion: reduce`.
 */
export const MotionNumber: React.FC<MotionNumberProps> = ({
  value,
  format = 'number',
  duration = 650,
  className,
}) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    prevRef.current = endVal;

    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(endVal);
      return;
    }

    // Start from 0 on initial mount if value > 0 for a crisp roll-up effect
    const fromVal = startVal;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = fromVal + (endVal - fromVal) * eased;
      setDisplay(current);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(endVal);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  // Also run a quick roll-up from 0 on first mount for non-zero numbers
  useEffect(() => {
    if (value === 0) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rounded = Math.round(display);
  const formatted =
    format === 'inr'
      ? formatINR(rounded)
      : format === 'percent'
      ? `${rounded}%`
      : rounded.toLocaleString('en-IN');

  return <span className={className}>{formatted}</span>;
};
