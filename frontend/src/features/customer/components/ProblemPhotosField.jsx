import { useTranslation } from 'react-i18next';
import { FileUpload } from '@/components/ui';

const MAX_PROBLEM_PHOTOS = 3;

export default function ProblemPhotosField({ value, onChange }) {
  const { t } = useTranslation('customer');
  const full = value.length >= MAX_PROBLEM_PHOTOS;

  return (
    <FileUpload
      label={t('request.photos')}
      hint={full ? t('request.photosFull') : t('request.photosHint', { max: MAX_PROBLEM_PHOTOS })}
      value={value}
      onChange={(files) => onChange(files.slice(0, MAX_PROBLEM_PHOTOS))}
      accept="image/jpeg,image/png,image/webp"
      multiple
      camera
      maxSizeMB={10}
      disabled={full}
    />
  );
}
