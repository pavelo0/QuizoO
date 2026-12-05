import {
  authState,
  publicUser,
  resetAuthState,
} from '@/features/auth-session/model/authTestState';
import { RedirectIfSignedIn } from '@/features/auth-guard';
import { renderWithI18n } from '@/shared/test/render';
import { ThemeProvider } from '@/shared/ui/theme/ThemeProvider';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LandingLayout from '@/app/layouts/LandingLayout';
import LandingPage from './LandingPage';

vi.mock('@/features/auth-session', async () => {
  const actual = await vi.importActual<
    typeof import('@/features/auth-session')
  >('@/features/auth-session');
  const state = await import('@/features/auth-session/model/authTestState');
  return { ...actual, useAuthContext: () => state.authState };
});

function renderLanding() {
  return renderWithI18n(
    <ThemeProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <RedirectIfSignedIn>
                <LandingLayout />
              </RedirectIfSignedIn>
            }
          >
            <Route index element={<LandingPage />} />
          </Route>
          <Route path="/app" element={<p>user home</p>} />
          <Route path="/auth/register" element={<p>register page</p>} />
          <Route path="/auth/login" element={<p>login page</p>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('LandingPage', () => {
  beforeEach(() => {
    resetAuthState();
    localStorage.setItem('quizoo-theme', 'light');
    localStorage.setItem('quizo.locale', 'en');
    document.documentElement.classList.remove('dark');
  });

  it('оставляет гостя на публичной странице', () => {
    renderLanding();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      "Don't just read.",
    );
    const starts = screen.getAllByRole('link', { name: 'Start learning' });
    expect(starts.length).toBeGreaterThan(0);
    for (const link of starts) {
      expect(link).toHaveAttribute('href', '/auth/register');
    }
    expect(screen.queryByText('user home')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Dark mode' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Language' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Your quiz, your questions' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'A code for the group, and your XP',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Quiz by code')).toBeInTheDocument();
    expect(screen.getByText('Five question types')).toBeInTheDocument();
    const previewBadge = screen
      .getAllByText('Review mistakes')
      .find((node) => node.tagName === 'P');
    expect(previewBadge).toHaveClass('bg-(--accent-yellow)');
    expect(previewBadge).not.toHaveClass('bg-(--yellow-tint)');
    const mascot = document.querySelector('main svg');
    const mascotHtml = mascot?.innerHTML ?? '';
    expect(mascotHtml).toContain('fill="#F4EEFC"');
    expect(mascotHtml).toContain('stroke="#24315C"');
    expect(mascotHtml).toContain('stroke="#FFFFFF"');
    expect(mascotHtml).not.toContain('currentColor');
    expect(mascot?.getAttribute('class') ?? '').not.toContain('text-primary');
  });

  it('показывает новые секции на русском', async () => {
    const user = userEvent.setup();
    renderLanding();
    await user.click(screen.getByRole('button', { name: 'Language' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Не просто читай.',
    );
    expect(
      screen.getByRole('heading', { name: 'Свой квиз, свои вопросы' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Код для группы и твой опыт' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Разбор ошибок').length).toBeGreaterThan(0);
    expect(screen.getByText('Квиз по коду')).toBeInTheDocument();
  });

  it('уводит вошедшего пользователя с лендинга', () => {
    authState.user = publicUser('USER');
    renderLanding();
    expect(screen.getByText('user home')).toBeInTheDocument();
    expect(screen.queryByText("Don't just read.")).not.toBeInTheDocument();
  });
});
