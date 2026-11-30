import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '@/test/utils';
import AssistantChat from './AssistantChat';

const state = vi.hoisted(() => ({ status: null, chat: null }));

vi.mock('@/hooks/assistant', async (importOriginal) => ({
  ...(await importOriginal()),
  useAssistantStatus: () => ({ data: state.status }),
  useAssistantChat: () => state.chat,
}));

const customer = { id: 1, role: 'CUSTOMER', full_name: 'Nusrat' };
const worker = { id: 2, role: 'WORKER', full_name: 'Rahim' };
const rahim = {
  id: 7,
  display_name: 'Rahim Uddin',
  trust_score: 82,
  is_new: false,
  avg_rating: 4.4,
  review_count: 28,
  visit_charge: 300,
  availability_status: 'AVAILABLE',
  photo: null,
};

function chatWith(messages = []) {
  return { messages, sending: false, send: vi.fn(), reset: { mutate: vi.fn() } };
}

describe('assistant chat', () => {
  beforeEach(() => {
    state.status = { enabled: true, remaining_today: 29, daily_limit: 30 };
    state.chat = chatWith();
  });

  it('stays hidden while the assistant is off', () => {
    state.status = { enabled: false };
    renderPage(<AssistantChat />, { user: customer });
    expect(screen.queryByRole('button', { name: /Ask ShebaNearBD/ })).not.toBeInTheDocument();
  });

  it('opens and sends a suggested question', async () => {
    const user = userEvent.setup();
    renderPage(<AssistantChat />, { user: customer });

    await user.click(screen.getByRole('button', { name: /Ask ShebaNearBD/ }));
    await user.click(screen.getByRole('button', { name: 'My AC is not cooling' }));

    expect(state.chat.send).toHaveBeenCalledWith('My AC is not cooling');
    expect(screen.getByText('29 messages left today')).toBeInTheDocument();
  });

  it('shows the reply with a bookable worker card for customers', async () => {
    const user = userEvent.setup();
    state.chat = chatWith([
      { id: 'u1', role: 'user', text: 'AC broken' },
      { id: 'a1', role: 'assistant', parts: { m1: 'Try Rahim.' }, workers: [rahim] },
    ]);
    renderPage(<AssistantChat />, { user: customer });

    await user.click(screen.getByRole('button', { name: /Ask ShebaNearBD/ }));

    expect(screen.getByText('Try Rahim.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book' })).toHaveAttribute(
      'href',
      '/customer/requests/new?worker=7',
    );
  });

  it('does not offer booking to workers', async () => {
    const user = userEvent.setup();
    state.chat = chatWith([
      { id: 'a1', role: 'assistant', parts: { m1: 'Here.' }, workers: [rahim] },
    ]);
    renderPage(<AssistantChat />, { user: worker });

    await user.click(screen.getByRole('button', { name: /Ask ShebaNearBD/ }));

    expect(screen.getByRole('link', { name: 'Rahim Uddin' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Book' })).not.toBeInTheDocument();
  });

  it('shows a friendly error from the stream', async () => {
    const user = userEvent.setup();
    state.chat = chatWith([
      { id: 'a1', role: 'assistant', parts: {}, errorCode: 'assistant_unavailable' },
    ]);
    renderPage(<AssistantChat />, { user: customer });

    await user.click(screen.getByRole('button', { name: /Ask ShebaNearBD/ }));

    expect(screen.getByText(/The assistant is busy right now/)).toBeInTheDocument();
  });
});
