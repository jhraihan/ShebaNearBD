import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '@/test/utils';
import PushPrompt from './PushPrompt';

const state = vi.hoisted(() => ({ push: null }));

vi.mock('@/hooks/push', () => ({ usePushNotifications: () => state.push }));

function pushState(overrides = {}) {
  return {
    supported: true,
    available: true,
    loading: false,
    subscribed: false,
    permission: 'default',
    enable: { mutate: vi.fn(), isPending: false },
    disable: { mutate: vi.fn(), isPending: false },
    ...overrides,
  };
}

describe('push prompt', () => {
  beforeEach(() => localStorage.clear());

  it('offers to turn on alerts', async () => {
    const user = userEvent.setup();
    state.push = pushState();
    renderPage(<PushPrompt />);

    await user.click(screen.getByRole('button', { name: 'Turn on alerts' }));

    expect(state.push.enable.mutate).toHaveBeenCalled();
  });

  it('stays hidden once alerts are on or blocked', () => {
    state.push = pushState({ subscribed: true });
    const { unmount } = renderPage(<PushPrompt />);
    expect(screen.queryByText('Get alerts on this phone')).not.toBeInTheDocument();
    unmount();

    state.push = pushState({ permission: 'denied' });
    renderPage(<PushPrompt />);
    expect(screen.queryByText('Get alerts on this phone')).not.toBeInTheDocument();
  });

  it('remembers when it is dismissed', async () => {
    const user = userEvent.setup();
    state.push = pushState();
    const { unmount } = renderPage(<PushPrompt />);

    await user.click(screen.getByRole('button', { name: 'Not now' }));
    unmount();
    renderPage(<PushPrompt />);

    expect(screen.queryByText('Get alerts on this phone')).not.toBeInTheDocument();
  });
});
