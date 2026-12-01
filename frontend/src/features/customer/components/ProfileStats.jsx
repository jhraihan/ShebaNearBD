import { CalendarCheck, CheckCheck, Heart, Hourglass, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatNumber } from '@/lib/format';

const ITEMS = [
  {
    key: 'bookings',
    icon: CalendarCheck,
    to: '/customer/bookings',
    tone: 'bg-sky-50 text-sky-700',
  },
  { key: 'active', icon: Hourglass, to: '/customer/bookings', tone: 'bg-amber-50 text-amber-700' },
  {
    key: 'completed',
    icon: CheckCheck,
    to: '/customer/bookings',
    tone: 'bg-emerald-50 text-emerald-700',
  },
  { key: 'reviews', icon: Star, to: '/customer/bookings', tone: 'bg-yellow-50 text-yellow-700' },
  {
    key: 'saved_workers',
    icon: Heart,
    to: '/customer/favourites',
    tone: 'bg-rose-50 text-rose-700',
  },
];

export default function ProfileStats({ stats }) {
  const { t, i18n } = useTranslation('customer');
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {ITEMS.map(({ key, icon: Icon, to, tone }) => (
        <li key={key}>
          <Link
            to={to}
            className="lift flex h-full flex-col gap-2 rounded-2xl border border-gray-200 bg-white p-4 hover:border-brand-300"
          >
            <span className={`grid size-9 place-items-center rounded-xl ${tone}`}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="text-2xl font-bold text-gray-900">
              {formatNumber(stats[key], i18n.language)}
            </span>
            <span className="text-sm text-gray-600">{t(`profile.stats.${key}`)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
