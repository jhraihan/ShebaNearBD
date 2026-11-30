import { ImageOff, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { useRequestPhoto } from '@/hooks/bookings';
import { cn } from '@/lib/cn';
import { useObjectUrl } from '@/lib/objectUrl';

function PhotoImage({ photoId, className, fit = 'object-cover' }) {
  const { t } = useTranslation();
  const { data, isPending, isError } = useRequestPhoto(photoId);
  const url = useObjectUrl(data ?? null);

  if (isPending) {
    return (
      <span className={cn('grid place-items-center bg-gray-100', className)}>
        <Spinner />
      </span>
    );
  }
  if (isError || !url) {
    return (
      <span
        className={cn('grid place-items-center bg-gray-100 text-gray-400', className)}
        title={t('photos.loadError')}
      >
        <ImageOff className="size-6" aria-hidden="true" />
      </span>
    );
  }
  return <img src={url} alt="" className={cn(fit, className)} />;
}

export default function RequestPhotos({ photos = [], onRemove, removingId, className }) {
  const { t } = useTranslation();
  const [openId, setOpenId] = useState(null);

  if (photos.length === 0) return null;

  return (
    <>
      <ul className={cn('flex flex-wrap gap-3', className)}>
        {photos.map((photo, index) => (
          <li key={photo.id} className="relative">
            <button
              type="button"
              onClick={() => setOpenId(photo.id)}
              aria-label={t('photos.open', { number: index + 1 })}
              className="block overflow-hidden rounded-2xl ring-1 ring-gray-200 transition hover:ring-brand-400 focus-visible:ring-2"
            >
              <PhotoImage photoId={photo.id} className="size-24 sm:size-28" />
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(photo.id)}
                disabled={removingId === photo.id}
                aria-label={t('photos.remove', { number: index + 1 })}
                className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-white text-gray-700 shadow ring-1 ring-gray-200 hover:text-red-600 disabled:opacity-60"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <Modal
        open={openId !== null}
        onClose={() => setOpenId(null)}
        title={t('photos.title')}
        size="lg"
      >
        {openId !== null && (
          <PhotoImage
            photoId={openId}
            fit="object-contain"
            className="max-h-[70vh] w-full rounded-2xl"
          />
        )}
      </Modal>
    </>
  );
}
