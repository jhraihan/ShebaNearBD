import { BellOff, BellRing } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useToast } from '@/components/ui/toast-context';
import { usePushNotifications } from '@/hooks/push';
import { isInstalledApp, isIos } from '@/lib/push';

function statusText(push) {
  if (!push.supported) return isIos() && !isInstalledApp() ? 'push.iosHint' : 'push.unsupported';
  if (!push.available) return 'push.notReady';
  if (push.permission === 'denied') return 'push.blocked';
  return push.subscribed ? 'push.onHere' : 'push.offHere';
}

export default function PushSettings({ size = 'lg' }) {
  const { t } = useTranslation();
  const toast = useToast();
  const push = usePushNotifications();
  const canToggle = push.available && push.permission !== 'denied' && !push.loading;
  const onError = (error) =>
    toast.error(t(error.message === 'permission_denied' ? 'push.denied' : 'push.failed'));

  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold text-gray-900">{t('push.settingsTitle')}</p>
        <p className="text-sm text-gray-600">{t(statusText(push))}</p>
      </div>
      {canToggle &&
        (push.subscribed ? (
          <Button
            size={size}
            variant="outline"
            icon={BellOff}
            loading={push.disable.isPending}
            onClick={() => push.disable.mutate(undefined, { onError })}
          >
            {t('push.disable')}
          </Button>
        ) : (
          <Button
            size={size}
            icon={BellRing}
            loading={push.enable.isPending}
            onClick={() =>
              push.enable.mutate(undefined, {
                onSuccess: () => toast.success(t('push.turnedOn')),
                onError,
              })
            }
          >
            {t('push.enable')}
          </Button>
        ))}
    </Card>
  );
}
