import {
  authState,
  publicUser,
  resetAuthState,
} from '@/features/auth-session/model/authTestState';
import { ThemeProvider } from '@/shared/ui/theme/ThemeProvider';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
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

function renderShell(ui: ReactElement) {
  return renderWithI18n(
    <ThemeProvider>
      <MemoryRouter>{ui}</MemoryRouter>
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
    expect(
      screen.getByRole('link', { name: 'My Modules' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Statistics' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Users' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Language' }));
    expect(
      screen.getByRole('link', { name: 'Мои модули' }),
    ).toBeInTheDocument();
  });

  it('показывает админские разделы администратору', () => {
    authState.user = publicUser('ADMIN');
    renderShell(<ServiceHeader />);
    expect(screen.getByRole('link', { name: 'Users' })).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Statistics' }),
    ).not.toBeInTheDocument();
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
