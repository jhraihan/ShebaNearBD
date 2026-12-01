import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderPage } from '@/test/utils';
import CustomerProfilePage from './CustomerProfilePage';

const update = vi.hoisted(() => ({ mutate: vi.fn(), isPending: false }));

vi.mock('@/hooks/customers', () => ({
  useCustomerProfile: () => ({
    isPending: false,
    isError: false,
    data: {
      full_name: 'Nusrat Jahan',
      phone: '+8801712345678',
      email: null,
      member_since: '2026-03-01T10:00:00Z',
      photo: null,
      default_area: null,
      stats: { bookings: 6, active: 4, completed: 1, reviews: 1, saved_workers: 2 },
    },
  }),
  useUpdateCustomerProfile: () => update,
  useUploadCustomerPhoto: () => ({ mutate: vi.fn(), isPending: false }),
  useRemoveCustomerPhoto: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/catalog', () => ({
  useAreas: () => ({ data: [{ id: 3, slug: 'mirpur', name_en: 'Mirpur', name_bn: 'মিরপুর' }] }),
}));

describe('customer profile', () => {
  it('shows the person, their numbers and links', () => {
    renderPage(<CustomerProfilePage />);

    expect(screen.getByRole('heading', { name: 'Nusrat Jahan' })).toBeInTheDocument();
    expect(screen.getByText('+8801712345678')).toBeInTheDocument();
    expect(screen.getByText('Reviews written')).toBeInTheDocument();
    const links = within(screen.getByRole('navigation', { name: 'My profile' }));
    expect(links.getByRole('link', { name: 'Saved workers' })).toHaveAttribute(
      'href',
      '/customer/favourites',
    );
    expect(links.getByRole('link', { name: 'Account settings and password' })).toHaveAttribute(
      'href',
      '/account',
    );
  });

  it('saves the area used to find nearby workers', async () => {
    const user = userEvent.setup();
    renderPage(<CustomerProfilePage />);

    await user.selectOptions(screen.getByLabelText('Area'), '3');
    await user.click(screen.getByRole('button', { name: 'Save area' }));

    expect(update.mutate).toHaveBeenCalledWith({ default_area: 3 }, expect.any(Object));
  });
});
