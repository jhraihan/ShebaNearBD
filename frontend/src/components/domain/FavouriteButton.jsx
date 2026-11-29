import { Heart } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { getErrorMessage } from '@/api/errors';
import { useToast } from '@/components/ui/toast-context';
import { useAuth } from '@/hooks/auth';
import { useSetFavourite } from '@/hooks/favourites';
import { cn } from '@/lib/cn';

export default function FavouriteButton({ worker, withLabel = false, className }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const setFavourite = useSetFavourite();
  const [optimistic, setOptimistic] = useState(null);
  const saved = optimistic ?? Boolean(worker.is_favourite);

  if (user && user.role !== 'CUSTOMER') return null;

  const toggle = () => {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    const next = !saved;
    setOptimistic(next);
    setFavourite.mutate(
      { id: worker.id, saved: next },
      {
        onSuccess: () => toast.success(t(next ? 'favourite.added' : 'favourite.removed')),
        onError: (error) => toast.error(getErrorMessage(error, t)),
        onSettled: () => setOptimistic(null),
      },
    );
  };

  const label = t(saved ? 'favourite.remove' : 'favourite.add', { name: worker.display_name });

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={withLabel ? undefined : label}
      title={label}
      disabled={setFavourite.isPending}
      className={cn(
        'relative z-10 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-95 disabled:opacity-70',
        withLabel ? 'px-4 ring-1' : 'p-2',
        saved
          ? 'bg-rose-50 text-rose-600 ring-rose-200 hover:bg-rose-100'
          : 'text-gray-500 ring-gray-200 hover:bg-gray-100 hover:text-rose-600',
        className,
      )}
    >
      <Heart className={cn('size-5', saved && 'fill-current')} aria-hidden="true" />
      {withLabel && <span>{t(saved ? 'favourite.saved' : 'favourite.save')}</span>}
    </button>
  );
}
