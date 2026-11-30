import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/lib/format';

const DURATION_MS = 1100;

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export default function CountUp({ value = 0, options, className }) {
  const { i18n } = useTranslation();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (prefersReducedMotion()) {
      const frame = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(frame);
    }
    let frame;
    const start = performance.now();
    const tick = () => {
      const progress = Math.min(1, Math.max(0, (performance.now() - start) / DURATION_MS));
      const eased = 1 - (1 - progress) ** 3;
      setShown(progress < 1 ? target * eased : target);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const decimals = options?.maximumFractionDigits ?? 0;
  const rounded = decimals ? Number(shown.toFixed(decimals)) : Math.round(shown);
  return (
    <span className={className} aria-label={formatNumber(value, i18n.language, options)}>
      <span aria-hidden="true">{formatNumber(rounded, i18n.language, options)}</span>
    </span>
  );
}
