import { Camera, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '@/api/errors';
import { Avatar, useToast } from '@/components/ui';
import { useRemoveCustomerPhoto, useUploadCustomerPhoto } from '@/hooks/customers';

export default function ProfilePhoto({ profile }) {
  const { t } = useTranslation('customer');
  const toast = useToast();
  const pickerRef = useRef(null);
  const upload = useUploadCustomerPhoto();
  const remove = useRemoveCustomerPhoto();
  const onError = (error) => toast.error(getErrorMessage(error, t));

  const pick = (event) => {
    const [file] = event.target.files ?? [];
    event.target.value = '';
    if (!file) return;
    upload.mutate(file, { onSuccess: () => toast.success(t('profile.photoSaved')), onError });
  };

  return (
    <div className="relative shrink-0">
      <Avatar src={profile.photo} name={profile.full_name} size="xl" />
      <button
        type="button"
        onClick={() => pickerRef.current?.click()}
        disabled={upload.isPending}
        aria-label={t('profile.changePhoto')}
        title={t('profile.changePhoto')}
        className="absolute -right-1 -bottom-1 grid size-10 place-items-center rounded-full bg-brand-600 text-white shadow-lg ring-4 ring-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        <Camera className="size-5" aria-hidden="true" />
      </button>
      {profile.photo && (
        <button
          type="button"
          onClick={() => remove.mutate(undefined, { onError })}
          disabled={remove.isPending}
          aria-label={t('profile.removePhoto')}
          title={t('profile.removePhoto')}
          className="absolute -top-1 -right-1 grid size-8 place-items-center rounded-full bg-white text-gray-600 shadow ring-1 ring-gray-200 hover:text-red-600"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      )}
      <input
        ref={pickerRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={pick}
      />
    </div>
  );
}
