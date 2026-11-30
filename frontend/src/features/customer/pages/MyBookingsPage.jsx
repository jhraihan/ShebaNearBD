import { CalendarX } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CategoryIcon, StatusTag } from '@/components/domain';
import { EmptyState, ErrorState, LoadingState, PageHeader, Pagination } from '@/components/ui';
import { useBookings } from '@/hooks/bookings';
import { cn } from '@/lib/cn';
import { formatDate, localName } from '@/lib/format';
import BookAgainButton from '../components/BookAgainButton';

const TABS = ['active', 'past'];

export function BookingRow({ booking, showBookAgain = false }) {
  const { t, i18n } = useTranslation('customer');
  const { request } = booking;
  return (
    <div className="glass-strong lift relative flex flex-wrap items-center gap-3 rounded-2xl p-4 hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/15">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-100 to-lilac-300/50">
        <CategoryIcon name={request.category_detail.icon} className="size-6 text-brand-600" />
      </span>
      <div className="min-w-0 flex-1">
        <Link
          to={`/customer/bookings/${booking.id}`}
          className="font-semibold text-ink-900 after:absolute after:inset-0"
        >
          {localName(request.category_detail, i18n.language)}
        </Link>
        <p className="text-sm text-gray-600">
          {booking.worker.display_name} · {formatDate(request.preferred_date, i18n.language)} ·{' '}
          {t(`common:booking.slots.${request.preferred_slot}`)}
        </p>
      </div>
      <StatusTag status={booking.status} size="sm" />
      {showBookAgain && (
        <BookAgainButton booking={booking} size="sm" className="relative z-10 w-full sm:w-auto" />
      )}
    </div>
  );
}

export default function MyBookingsPage() {
  const { t } = useTranslation('customer');
  const [scope, setScope] = useState('active');
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useBookings({ scope, page });

  const switchTab = (next) => {
    setScope(next);
    setPage(1);
  };

  return (
    <div>
      <PageHeader title={t('bookings.title')} />
      <div role="tablist" className="mb-4 flex gap-2">
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={scope === key}
            onClick={() => switchTab(key)}
            className={cn(
              'min-h-11 rounded-xl px-4 font-medium',
              scope === key
                ? 'bg-brand-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100',
            )}
          >
            {t(`bookings.tabs.${key}`)}
          </button>
        ))}
      </div>

      {isPending && <LoadingState />}
      {isError && <ErrorState onRetry={refetch} />}
      {data?.results.length === 0 && <EmptyState icon={CalendarX} title={t('bookings.empty')} />}
      {data?.results.length > 0 && (
        <>
          <div className="space-y-3">
            {data.results.map((booking) => (
              <BookingRow key={booking.id} booking={booking} showBookAgain={scope === 'past'} />
            ))}
          </div>
          <Pagination page={page} count={data.count} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
