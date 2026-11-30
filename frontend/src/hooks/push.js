import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { USE_MOCKS } from '@/lib/config';
import {
  currentSubscription,
  keyToBytes,
  notificationPermission,
  pushSupported,
  readyRegistration,
} from '@/lib/push';
import { mockPushConfig, mockPushStatus, mockSetPushSubscribed } from '@/mocks/push';
import { api, apiOrMock } from './request';

const STATUS_KEY = ['push', 'status'];

function saveOnServer(subscription) {
  return api.post('/push/subscriptions/', subscription.toJSON());
}

async function readStatus() {
  if (USE_MOCKS) return mockPushStatus();
  const subscription = await currentSubscription();
  if (subscription && notificationPermission() === 'granted') {
    await saveOnServer(subscription).catch(() => {});
  }
  return { subscribed: Boolean(subscription) };
}

async function subscribe(publicKey) {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('permission_denied');
  if (USE_MOCKS) return mockSetPushSubscribed(true);
  const registration = await readyRegistration();
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyToBytes(publicKey),
    }));
  await saveOnServer(subscription);
  return null;
}

async function unsubscribe() {
  if (USE_MOCKS) return mockSetPushSubscribed(false);
  const subscription = await currentSubscription();
  if (!subscription) return null;
  await api.delete('/push/subscriptions/', { data: { endpoint: subscription.endpoint } });
  await subscription.unsubscribe();
  return null;
}

export async function forgetPushOnThisDevice(accessToken) {
  if (USE_MOCKS || !accessToken) return;
  try {
    const subscription = await currentSubscription();
    if (!subscription) return;
    await api.delete('/push/subscriptions/', {
      data: { endpoint: subscription.endpoint },
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    await subscription.unsubscribe();
  } catch {}
}

export function usePushNotifications() {
  const supported = pushSupported();
  const queryClient = useQueryClient();
  const config = useQuery({
    queryKey: ['push', 'config'],
    queryFn: () =>
      apiOrMock(
        () => api.get('/push/config/'),
        () => mockPushConfig(),
      ),
    enabled: supported,
    staleTime: Infinity,
  });
  const status = useQuery({ queryKey: STATUS_KEY, queryFn: readStatus, enabled: supported });
  const refresh = () => queryClient.invalidateQueries({ queryKey: STATUS_KEY });
  const enable = useMutation({
    mutationFn: () => subscribe(config.data.public_key),
    onSettled: refresh,
  });
  const disable = useMutation({ mutationFn: unsubscribe, onSettled: refresh });

  return {
    supported,
    available: supported && Boolean(config.data?.enabled),
    loading: supported && (config.isPending || status.isPending),
    subscribed: Boolean(status.data?.subscribed),
    permission: notificationPermission(),
    enable,
    disable,
  };
}
