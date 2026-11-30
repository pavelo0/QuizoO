import {
  deleteAdminModule,
  fetchAdminModules,
  fetchAdminOverview,
  fetchAdminUsers,
  setAdminUserBlocked,
} from '@/entities/admin';
import { renderWithProviders } from '@/shared/test/render';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminDashboardPage from './AdminDashboardPage';
import AdminModulesPage from './AdminModulesPage';
import AdminUsersPage from './AdminUsersPage';

vi.mock('@/entities/admin', () => ({
  fetchAdminOverview: vi.fn(),
  fetchAdminUsers: vi.fn(),
  fetchAdminModules: vi.fn(),
  setAdminUserBlocked: vi.fn(),
  deleteAdminModule: vi.fn(),
}));

const userRow = {
  id: 'user-2',
  email: 'bob@quizoo.test',
  username: 'Bob',
  role: 'USER' as const,
  isBlocked: false,
  emailVerified: true,
  avatarMime: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  moduleCount: 1,
};

const moduleRow = {
  id: 'mod-9',
  title: 'Foreign quiz',
  description: null,
  type: 'QUIZ' as const,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  cardCount: 0,
  questionCount: 3,
  sessionCount: 1,
  owner: {
    id: 'user-2',
    email: 'bob@quizoo.test',
    username: 'Bob',
    isBlocked: false,
  },
};

describe('админка', () => {
  beforeEach(() => {
    vi.mocked(fetchAdminOverview).mockReset();
    vi.mocked(fetchAdminUsers).mockReset();
    vi.mocked(fetchAdminModules).mockReset();
    vi.mocked(setAdminUserBlocked).mockReset();
    vi.mocked(deleteAdminModule).mockReset();
  });

  it('показывает сводку', async () => {
    vi.mocked(fetchAdminOverview).mockResolvedValue({
      totalUsers: 12,
      totalModules: 7,
      sessionsToday: 3,
      blockedUsers: 1,
    });
    vi.mocked(fetchAdminUsers).mockResolvedValue([userRow]);
    vi.mocked(fetchAdminModules).mockResolvedValue([moduleRow]);
    renderWithProviders(<AdminDashboardPage />);
    expect(await screen.findByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getAllByText('Bob').length).toBeGreaterThan(0);
  });

  it('блокирует и разблокирует пользователя', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchAdminUsers)
      .mockResolvedValueOnce([userRow])
      .mockResolvedValueOnce([{ ...userRow, isBlocked: true }]);
    vi.mocked(setAdminUserBlocked).mockResolvedValue(undefined);
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText('bob@quizoo.test');
    await user.click(screen.getByRole('button', { name: 'Block' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Block user' }),
    );
    expect(setAdminUserBlocked).toHaveBeenCalledWith('user-2', true);
    expect(
      await screen.findByRole('button', { name: 'Unblock' }),
    ).toBeInTheDocument();
  });

  it('удаляет чужой модуль', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchAdminModules).mockResolvedValue([moduleRow]);
    vi.mocked(deleteAdminModule).mockResolvedValue(undefined);
    renderWithProviders(<AdminModulesPage />);
    await screen.findByText('Foreign quiz');
    await user.click(screen.getByRole('button', { name: 'Delete module' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(deleteAdminModule).toHaveBeenCalledWith('mod-9');
    expect(screen.queryByText('Foreign quiz')).not.toBeInTheDocument();
  });
});
