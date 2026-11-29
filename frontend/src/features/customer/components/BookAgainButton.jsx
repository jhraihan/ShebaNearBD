import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui';
import { ACTIVE_BOOKING_STATUSES } from '@/lib/constants';

function canBookAgain(booking) {
  return !ACTIVE_BOOKING_STATUSES.includes(booking.status);
}

function bookAgainPath(booking) {
  const params = new URLSearchParams({ worker: booking.worker.id });
  if (booking.request?.category) params.set('category', booking.request.category);
  if (booking.request?.area) params.set('area', booking.request.area);
  return `/customer/requests/new?${params}`;
}

export default function BookAgainButton({ booking, className, ...props }) {
  const { t } = useTranslation('customer');
  if (!canBookAgain(booking)) return null;
  return (
    <Button
      as={Link}
      to={bookAgainPath(booking)}
      variant="outline"
      icon={RotateCcw}
      className={className}
      {...props}
    >
      {t('bookAgain.action')}
    </Button>
  );
}
