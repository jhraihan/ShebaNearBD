import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderPage } from '@/test/utils';
import RequestPhotos from './RequestPhotos';

vi.mock('@/hooks/bookings', () => ({
  useRequestPhoto: () => ({
    data: new Blob(['x'], { type: 'image/jpeg' }),
    isPending: false,
    isError: false,
  }),
}));

beforeAll(() => {
  URL.createObjectURL ??= () => 'blob:photo';
  URL.revokeObjectURL ??= () => {};
});

const photos = [
  { id: 1, created_at: '2026-11-30T10:00:00Z' },
  { id: 2, created_at: '2026-11-30T10:01:00Z' },
];

describe('request photos', () => {
  it('shows nothing when there are no photos', () => {
    renderPage(<RequestPhotos photos={[]} />);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows a thumbnail per photo without remove buttons for viewers', () => {
    renderPage(<RequestPhotos photos={photos} />);
    expect(screen.getByRole('button', { name: 'Open photo 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open photo 2' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument();
  });

  it('lets the owner remove a photo', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    renderPage(<RequestPhotos photos={photos} onRemove={onRemove} />);

    await user.click(screen.getByRole('button', { name: 'Remove photo 2' }));

    expect(onRemove).toHaveBeenCalledWith(2);
  });
});
