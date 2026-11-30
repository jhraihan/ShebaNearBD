import { BellRing, Share, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/toast-context';
import { usePushNotifications } from '@/hooks/push';
import { cn } from '@/lib/cn';
import { isInstalledApp, isIos } from '@/lib/push';

const DISMISS_KEY = 'skillpass.pushPromptDismissed';

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function saveDismissed() {
  try {
    localStorage.setItem(DISMISS_KEY, '1');
  } catch {}
}

export default function PushPrompt({ size = 'lg', className }) {
  const { t } = useTranslation();
  const toast = useToast();
  const push = usePushNotifications();
  const [dismissed, setDismissed] = useState(readDismissed);
  const needsInstall = !push.supported && isIos() && !isInstalledApp();

  if (dismissed || push.loading || push.subscribed || push.permission === 'denied') return null;
  if (!push.available && !needsInstall) return null;

  const dismiss = () => {
    saveDismissed();
    setDismissed(true);
  };
  const turnOn = () =>
    push.enable.mutate(undefined, {
      onSuccess: () => toast.success(t('push.turnedOn')),
      onError: (error) =>
        toast.error(t(error.message === 'permission_denied' ? 'push.denied' : 'push.failed')),
    });

  return (
    <div
      className={cn(
        'relative flex flex-col gap-3 rounded-3xl bg-linear-to-br from-brand-600 to-brand-800 p-5 text-white shadow-soft sm:flex-row sm:items-center',
        className,
      )}
    >
      <BellRing className="size-9 shrink-0 animate-pulse-soft" aria-hidden="true" />
      <div className="flex-1 pr-8">
        <p className="text-lg font-bold">{t('push.title')}</p>
        <p className="text-white/85">{needsInstall ? t('push.iosHint') : t('push.text')}</p>
      </div>
      {needsInstall ? (
        <Share className="size-7 shrink-0" aria-hidden="true" />
      ) : (
        <Button
          size={size}
          variant="secondary"
          icon={BellRing}
          loading={push.enable.isPending}
          onClick={turnOn}
        >
          {t('push.enable')}
        </Button>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label={t('push.dismiss')}
        className="absolute top-3 right-3 rounded-xl p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
