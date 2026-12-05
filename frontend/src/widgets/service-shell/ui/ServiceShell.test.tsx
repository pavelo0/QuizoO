import {
  authState,
  publicUser,
  resetAuthState,
} from '@/features/auth-session/model/authTestState';
import { ThemeProvider } from '@/shared/ui/theme/ThemeProvider';
import { renderWithI18n } from '@/shared/test/render';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ServiceBurger from './ServiceBurger';
import ServiceHeader from './ServiceHeader';

vi.mock('@/features/auth-session', async () => {
  const actual = await vi.importActual<
    typeof import('@/features/auth-session')
  >('@/features/auth-session');
  const state = await import('@/features/auth-session/model/authTestState');
  return { ...actual, useAuthContext: () => state.authState };
});

vi.mock('@/shared/api/client', () => ({
  apiClient: { post: vi.fn() },
}));

function renderShell(ui: ReactElement, path = '/') {
  return renderWithI18n(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </ThemeProvider>,
  );
}

describe('оболочка', () => {
  beforeEach(() => {
    resetAuthState();
    localStorage.setItem('quizoo-theme', 'light');
    document.documentElement.classList.remove('dark');
  });

  it('прячет админские разделы от пользователя и переключает язык', async () => {
    const user = userEvent.setup();
    authState.user = publicUser('USER');
    renderShell(<ServiceHeader />);
    const nav = screen.getByRole('navigation', { name: 'App' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent?.replace(/\s+/g, ' ').trim()),
    ).toEqual([
      'My Modules',
      'Thematic sets',
      'Quiz assignments',
      'Statistics',
    ]);
    expect(
      screen.queryByRole('link', { name: 'Users' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Language' }));
    expect(
      within(screen.getByRole('navigation', { name: 'Навигация приложения' }))
        .getAllByRole('link')
        .map((link) => link.textContent?.replace(/\s+/g, ' ').trim()),
    ).toEqual(['Мои модули', 'Тематические наборы', 'Занятия', 'Статистика']);
  });

  it('показывает админские разделы администратору', () => {
    authState.user = publicUser('ADMIN');
    renderShell(<ServiceHeader />);
    expect(screen.getByRole('link', { name: 'Users' })).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Statistics' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Thematic sets' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Quiz assignments' }),
    ).not.toBeInTheDocument();
  });

  it('подсвечивает набор и занятие на своих маршрутах', () => {
    authState.user = publicUser('USER');
    const { unmount } = renderShell(<ServiceHeader />, '/app/sets/set-1');
    expect(screen.getByRole('link', { name: 'Thematic sets' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      screen.getByRole('link', { name: 'My Modules' }),
    ).not.toHaveAttribute('aria-current');
    unmount();

    renderShell(
      <ServiceBurger
        phase="open"
        onDismiss={vi.fn()}
        onExitComplete={vi.fn()}
      />,
      '/app/assignments/job-1',
    );
    const nav = screen.getByRole('navigation', { name: 'App' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent?.replace(/\s+/g, ' ').trim()),
    ).toEqual([
      'My Modules',
      'Thematic sets',
      'Quiz assignments',
      'Statistics',
    ]);
    expect(
      screen.getByRole('link', { name: 'Quiz assignments' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('переключает тему', async () => {
    const user = userEvent.setup();
    authState.user = publicUser('USER');
    renderShell(
      <ServiceBurger
        phase="open"
        onDismiss={vi.fn()}
        onExitComplete={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Dark mode' }));
    expect(
      screen.getByRole('button', { name: 'Light mode' }),
    ).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
