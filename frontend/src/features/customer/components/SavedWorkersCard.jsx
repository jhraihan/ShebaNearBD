import { CalendarPlus, Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TrustScorePill } from '@/components/domain';
import { Avatar, Button, Card, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { useFavourites } from '@/hooks/favourites';

const PREVIEW = 3;

export default function SavedWorkersCard() {
  const { t } = useTranslation('customer');
  const { data, isPending, isError, refetch } = useFavourites();
  const workers = data?.results.slice(0, PREVIEW) ?? [];

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-gray-900">{t('favourites.title')}</h2>
        {data?.count > 0 && (
          <Link
            to="/customer/favourites"
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            {t('favourites.viewAll', { count: data.count })}
          </Link>
        )}
      </div>
      {isPending && <LoadingState className="py-6" />}
      {isError && <ErrorState onRetry={refetch} className="py-6" />}
      {data?.results.length === 0 && (
        <EmptyState
          icon={Heart}
          title={t('favourites.empty')}
          description={t('favourites.emptyHint')}
          className="py-6"
        />
      )}
      <ul className="space-y-3">
        {workers.map((worker) => (
          <li
            key={worker.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3"
          >
            <Avatar src={worker.photo} name={worker.display_name} size="md" />
            <div className="min-w-0 flex-1 basis-36">
              <Link
                to={`/workers/${worker.id}`}
                className="block truncate font-semibold text-gray-900 hover:underline"
              >
                {worker.display_name}
              </Link>
              <TrustScorePill score={worker.trust_score} isNew={worker.is_new} />
            </div>
            {worker.availability_status !== 'OFFLINE' && (
              <Button
                as={Link}
                to={`/customer/requests/new?worker=${worker.id}`}
                variant="outline"
                icon={CalendarPlus}
                className="ml-auto"
              >
                {t('favourites.book')}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
