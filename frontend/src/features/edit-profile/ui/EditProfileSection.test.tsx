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
import { EditProfileSection } from './EditProfileSection';
import { SignOutButton } from '@/features/sign-out';

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock('react-hot-toast', () => ({ toast, default: toast }));

vi.mock('@/features/auth-session', async () => {
  const actual = await vi.importActual<
    typeof import('@/features/auth-session')
  >('@/features/auth-session');
  const state = await import('@/features/auth-session/model/authTestState');
  return { ...actual, useAuthContext: () => state.authState };
});

vi.mock('@/shared/api/client', () => ({
  apiClient: { patch: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

describe('профиль', () => {
  beforeEach(() => {
    resetAuthState();
    authState.user = publicUser('USER');
    authState.refresh.mockResolvedValue(publicUser('USER'));
    vi.mocked(apiClient.patch).mockReset();
    vi.mocked(apiClient.post).mockReset();
    toast.success.mockReset();
  });

  it('сохраняет новое имя', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.patch).mockResolvedValue({ data: publicUser('USER') });
    renderWithProviders(<EditProfileSection />);
    const name = screen.getByLabelText('Display name');
    await user.clear(name);
    await user.type(name, 'Pavel');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(apiClient.patch).toHaveBeenCalledWith('/users/me', {
      username: 'Pavel',
    });
  });

  it('выходит из аккаунта', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} });
    renderWithProviders(<SignOutButton />);
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(apiClient.post).toHaveBeenCalledWith('/auth/logout');
    expect(authState.signOutLocal).toHaveBeenCalled();
  });
});
