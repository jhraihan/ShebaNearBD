import { MapPin, Save } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '@/api/errors';
import { Button, Card, Select, useToast } from '@/components/ui';
import { useAreas } from '@/hooks/catalog';
import { useUpdateCustomerProfile } from '@/hooks/customers';
import { localName } from '@/lib/format';

export default function AreaSetting({ profile }) {
  const { t, i18n } = useTranslation('customer');
  const toast = useToast();
  const { data: areas = [] } = useAreas();
  const update = useUpdateCustomerProfile();
  const saved = profile.default_area ? String(profile.default_area) : '';
  const [area, setArea] = useState(saved);
  const options = [
    { value: '', label: t('profile.noArea') },
    ...areas.map((item) => ({ value: String(item.id), label: localName(item, i18n.language) })),
  ];

  const save = () =>
    update.mutate(
      { default_area: area ? Number(area) : null },
      {
        onSuccess: () => toast.success(t('profile.areaSaved')),
        onError: (error) => toast.error(getErrorMessage(error, t)),
      },
    );

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2">
        <MapPin className="size-5 text-brand-600" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-gray-900">{t('profile.areaTitle')}</h2>
      </div>
      <p className="text-sm text-gray-600">{t('profile.areaHint')}</p>
      <div className="flex flex-wrap items-end gap-3">
        <Select
          label={t('profile.area')}
          value={area}
          onChange={(event) => setArea(event.target.value)}
          options={options}
          className="min-w-56 flex-1"
        />
        <Button icon={Save} onClick={save} loading={update.isPending} disabled={area === saved}>
          {t('profile.saveArea')}
        </Button>
      </div>
    </Card>
  );
}
