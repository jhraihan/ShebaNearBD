import { CalendarPlus, CircleSlash, Heart, Search } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { WorkerCard } from '@/components/domain';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
} from '@/components/ui';
import { useFavourites } from '@/hooks/favourites';

function BookFooter({ worker }) {
  const { t } = useTranslation('customer');
  if (worker.availability_status === 'OFFLINE') {
    return (
      <Button variant="outline" icon={CircleSlash} fullWidth disabled>
        {t('favourites.offline')}
      </Button>
    );
  }
  return (
    <Button
      as={Link}
      to={`/customer/requests/new?worker=${worker.id}`}
      icon={CalendarPlus}
      fullWidth
    >
      {t('favourites.book')}
    </Button>
  );
}

export default function FavouritesPage() {
  const { t } = useTranslation('customer');
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useFavourites({ page });

  return (
    <div>
      <PageHeader title={t('favourites.title')} description={t('favourites.subtitle')} />
      {isPending && <LoadingState />}
      {isError && <ErrorState onRetry={refetch} />}
      {data?.results.length === 0 && (
        <EmptyState
          icon={Heart}
          title={t('favourites.empty')}
          description={t('favourites.emptyHint')}
          action={
            <Button as={Link} to="/workers" icon={Search}>
              {t('favourites.find')}
            </Button>
          }
        />
      )}
      {data?.results.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.results.map((worker) => (
              <WorkerCard key={worker.id} worker={worker} footer={<BookFooter worker={worker} />} />
            ))}
          </div>
          <Pagination page={page} count={data.count} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
