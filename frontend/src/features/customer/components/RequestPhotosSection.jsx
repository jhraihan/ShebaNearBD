import { Camera } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '@/api/errors';
import { RequestPhotos } from '@/components/domain';
import { Button, useToast } from '@/components/ui';
import { useAddRequestPhoto, useRemoveRequestPhoto } from '@/hooks/bookings';

const MAX_PHOTOS = 3;
const EDITABLE = ['OPEN', 'BOOKED'];

export default function RequestPhotosSection({ request }) {
  const { t } = useTranslation('customer');
  const toast = useToast();
  const pickerRef = useRef(null);
  const addPhoto = useAddRequestPhoto(request.id);
  const removePhoto = useRemoveRequestPhoto(request.id);
  const photos = request.photos ?? [];
  const editable = EDITABLE.includes(request.status);

  if (!editable && photos.length === 0) return null;

  const onError = (error) => toast.error(getErrorMessage(error, t));
  const onPick = (event) => {
    const [file] = event.target.files ?? [];
    event.target.value = '';
    if (file) addPhoto.mutate(file, { onError });
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm text-gray-500">{t('summary.photos')}</h3>
      <RequestPhotos
        photos={photos}
        onRemove={editable ? (id) => removePhoto.mutate(id, { onError }) : undefined}
        removingId={removePhoto.isPending ? removePhoto.variables : null}
      />
      {editable && photos.length < MAX_PHOTOS && (
        <>
          <Button
            variant="outline"
            icon={Camera}
            loading={addPhoto.isPending}
            onClick={() => pickerRef.current?.click()}
          >
            {t('summary.addPhoto')}
          </Button>
          <input
            ref={pickerRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            onChange={onPick}
          />
        </>
      )}
    </div>
  );
}
