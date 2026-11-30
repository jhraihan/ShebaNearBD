import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';

export function LogoMark({ className }) {
  const gradientId = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f9cff" />
          <stop offset="0.6" stopColor="#2b7bf6" />
          <stop offset="1" stopColor="#7b61ff" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${gradientId})`} />
      <path d="M32 11c-11 0-19 7.5-19.6 18h39.2C51 18.5 43 11 32 11z" fill="#ffc23d" />
      <rect x="9" y="27" width="46" height="6" rx="3" fill="#ffc23d" />
      <rect x="29.5" y="11.5" width="5" height="16" rx="2.5" fill="#fff" opacity="0.55" />
      <path
        d="M21 43l7.5 7.5L44 36"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Logo({ to = '/', compact = false, tone = 'dark', className }) {
  const { t } = useTranslation();
  return (
    <Link
      to={to}
      className={cn('group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap', className)}
    >
      <LogoMark className="size-10 shrink-0 drop-shadow-[0_8px_16px_rgb(43_123_246/0.35)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
      <span
        className={cn(
          'font-display text-xl font-bold tracking-tight',
          tone === 'light' ? 'text-white' : 'text-ink-900',
          compact && 'sr-only sm:not-sr-only',
        )}
      >
        {t('appName')}
      </span>
    </Link>
  );
}
