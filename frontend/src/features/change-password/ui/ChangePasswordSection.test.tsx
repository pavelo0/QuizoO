import {
  authState,
  publicUser,
  resetAuthState,
} from '@/features/auth-session/model/authTestState';
import { apiClient } from '@/shared/api/client';
import { renderWithProviders } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChangePasswordSection } from './ChangePasswordSection';

vi.mock('@/features/auth-session', async () => {
  const actual = await vi.importActual<
    typeof import('@/features/auth-session')
  >('@/features/auth-session');
  const state = await import('@/features/auth-session/model/authTestState');
  return { ...actual, useAuthContext: () => state.authState };
});

vi.mock('@/shared/api/client', () => ({
  apiClient: { patch: vi.fn(), post: vi.fn() },
}));

describe('ChangePasswordSection', () => {
  beforeEach(() => {
    resetAuthState();
    authState.user = publicUser('USER');
    vi.mocked(apiClient.patch).mockReset();
  });

  it('не меняет пароль, если подтверждение не совпало', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ChangePasswordSection />);
    await user.click(screen.getByRole('button', { name: 'Change password' }));
    await user.type(screen.getByLabelText('Current password'), 'Oldpass1!');
    await user.type(screen.getByLabelText('New password'), 'Password2!');
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'Password3!',
    );
    await user.click(screen.getByRole('button', { name: 'Update password' }));
    expect(
      await screen.findByText('Passwords do not match'),
    ).toBeInTheDocument();
    expect(apiClient.patch).not.toHaveBeenCalled();
  });
});
