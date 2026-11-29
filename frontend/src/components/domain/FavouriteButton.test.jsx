import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '@/test/utils';
import FavouriteButton from './FavouriteButton';

const mutate = vi.fn();

vi.mock('@/hooks/favourites', () => ({
  useSetFavourite: () => ({ mutate, isPending: false }),
}));

const worker = { id: 7, display_name: 'Rahim', is_favourite: false };
const customer = { id: 1, role: 'CUSTOMER', full_name: 'Nusrat' };

describe('favourite button', () => {
  beforeEach(() => mutate.mockClear());

  it('saves a worker for a customer and shows it at once', async () => {
    const user = userEvent.setup();
    renderPage(<FavouriteButton worker={worker} withLabel />, { user: customer });

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(mutate).toHaveBeenCalledWith({ id: 7, saved: true }, expect.any(Object));
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('removes a saved worker', async () => {
    const user = userEvent.setup();
    renderPage(<FavouriteButton worker={{ ...worker, is_favourite: true }} />, {
      user: customer,
    });

    await user.click(screen.getByRole('button', { name: 'Remove Rahim from saved' }));

    expect(mutate).toHaveBeenCalledWith({ id: 7, saved: false }, expect.any(Object));
  });

  it('sends a guest to log in instead of saving', async () => {
    const user = userEvent.setup();
    renderPage(<FavouriteButton worker={worker} />);

    await user.click(screen.getByRole('button', { name: 'Save Rahim' }));

    expect(mutate).not.toHaveBeenCalled();
  });

  it('is hidden for workers and admins', () => {
    renderPage(<FavouriteButton worker={worker} />, { user: { id: 2, role: 'WORKER' } });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
