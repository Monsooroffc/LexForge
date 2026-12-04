import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const LEXFORGE_EASE = [0.16, 1, 0.3, 1] as const;

export function AnimatedNumber({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prefersReduced || prevRef.current === value) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const from = prevRef.current;
    const to = value;
    const duration = 260;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(to);
        prevRef.current = to;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}

export function PageTransition({
  pageKey,
  children,
}: {
  pageKey: string;
  children: React.ReactNode;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      key={pageKey}
      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: LEXFORGE_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function EmptyWorkspaceState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  primaryAction?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void; disabled?: boolean };
}) {
  return (
    <div className="bg-white border border-[#E4E9F1] rounded-lg px-8 py-12 text-center max-w-2xl mx-auto">
      <div className="w-10 h-10 rounded-lg bg-[#F5F7FA] border border-[#E4E9F1] flex items-center justify-center mx-auto text-[#64748B]">
        {icon}
      </div>
      <h2 className="mt-4 text-base font-semibold text-[#172033]">{title}</h2>
      <p className="mt-1.5 text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {(primaryAction || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="px-4 py-2 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              {primaryAction.label}
            </button>
          )}
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              disabled={secondaryAction.disabled}
              className="px-4 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-[#172033] text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
