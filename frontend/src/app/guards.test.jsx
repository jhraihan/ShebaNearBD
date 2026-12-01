import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderPage } from '@/test/utils';
import { RequireRole } from './guards';

const customer = { id: 1, role: 'CUSTOMER', full_name: 'Nusrat Jahan' };
const admin = { id: 3, role: 'ADMIN', full_name: 'Karim Ahmed' };

function AdminPage() {
  return <p>Admin dashboard</p>;
}

describe('RequireRole', () => {
  it('explains the page is for admins instead of silently redirecting', () => {
    renderPage(
      <RequireRole roles={['ADMIN']}>
        <AdminPage />
      </RequireRole>,
      { user: customer },
    );

    expect(screen.queryByText('Admin dashboard')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'This page is for: Admin' })).toBeInTheDocument();
    expect(screen.getByText(/You are logged in as Nusrat Jahan \(Customer\)/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in with another account' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my home' })).toHaveAttribute(
      'href',
      '/customer',
    );
  });

  it('opens the page for the right role', () => {
    renderPage(
      <RequireRole roles={['ADMIN']}>
        <AdminPage />
      </RequireRole>,
      { user: admin },
    );

    expect(screen.getByText('Admin dashboard')).toBeInTheDocument();
  });
});
