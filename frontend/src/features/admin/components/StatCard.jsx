import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Card, CountUp } from '@/components/ui';
import { cn } from '@/lib/cn';

const TONES = {
  brand: 'bg-linear-to-br from-brand-400 to-lilac-500 text-white shadow-brand-500/30',
  navy: 'bg-linear-to-br from-mint-300 to-mint-500 text-ink-900 shadow-mint-500/30',
  amber: 'bg-linear-to-br from-electric-300 to-electric-500 text-ink-900 shadow-electric-500/30',
  red: 'bg-linear-to-br from-accent-300 to-accent-500 text-white shadow-accent-500/30',
};

export default function StatCard({ icon: Icon, label, value, hint, to, tone = 'brand' }) {
  const body = (
    <Card
      className={cn(
        'lift flex h-full items-start gap-3',
        to && 'hover:shadow-xl hover:shadow-brand-500/20',
      )}
    >
      {Icon && (
        <span
          className={cn(
            'flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-lg',
            TONES[tone],
          )}
        >
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-700/75">{label}</p>
        <p className="font-display text-3xl font-bold text-ink-900">
          {typeof value === 'number' ? <CountUp value={value} /> : value}
        </p>
        {hint && <p className="text-sm text-ink-700/60">{hint}</p>}
      </div>
      {to && <ArrowRight className="size-5 shrink-0 text-gray-400" aria-hidden="true" />}
    </Card>
  );

  return to ? (
    <Link to={to} className="block rounded-2xl focus-visible:outline-2">
      {body}
    </Link>
  ) : (
    body
  );
}
