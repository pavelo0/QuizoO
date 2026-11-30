import {
  authState,
  publicUser,
  resetAuthState,
} from '@/features/auth-session/model/authTestState';
import { RedirectIfSignedIn } from '@/features/auth-guard';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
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
    </MemoryRouter>,
  );
}

describe('LandingPage', () => {
  beforeEach(() => {
    resetAuthState();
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
  });

  it('уводит вошедшего пользователя с лендинга', () => {
    authState.user = publicUser('USER');
    renderLanding();
    expect(screen.getByText('user home')).toBeInTheDocument();
    expect(screen.queryByText("Don't just read.")).not.toBeInTheDocument();
  });
});
