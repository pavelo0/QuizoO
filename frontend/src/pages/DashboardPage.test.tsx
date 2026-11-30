import {
  authState,
  publicUser,
  resetAuthState,
} from '@/features/auth-session/model/authTestState';
import { deleteModuleById } from '@/features/delete-module';
import { fetchModuleList } from '@/entities/module';
import { fetchQuizAssignmentList } from '@/entities/quiz-assignment';
import { fetchStudySetList } from '@/entities/study-set';
import { moduleListItem } from '@/shared/test/moduleFixtures';
import { renderWithI18n } from '@/shared/test/render';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DashboardPage from './DashboardPage';

vi.mock('@/features/auth-session', async () => {
  const actual = await vi.importActual<
    typeof import('@/features/auth-session')
  >('@/features/auth-session');
  const state = await import('@/features/auth-session/model/authTestState');
  return { ...actual, useAuthContext: () => state.authState };
});

vi.mock('@/entities/module', async () => {
  const actual =
    await vi.importActual<typeof import('@/entities/module')>(
      '@/entities/module',
    );
  return { ...actual, fetchModuleList: vi.fn() };
});

vi.mock('@/entities/quiz-assignment', async () => {
  const actual = await vi.importActual<
    typeof import('@/entities/quiz-assignment')
  >('@/entities/quiz-assignment');
  return { ...actual, fetchQuizAssignmentList: vi.fn() };
});

vi.mock('@/entities/study-set', async () => {
  const actual = await vi.importActual<typeof import('@/entities/study-set')>(
    '@/entities/study-set',
  );
  return { ...actual, fetchStudySetList: vi.fn() };
});

vi.mock('@/features/delete-module', () => ({
  deleteModuleById: vi.fn(),
}));

function renderDashboard() {
  return renderWithI18n(
    <MemoryRouter initialEntries={['/app']}>
      <Routes>
        <Route path="/app" element={<DashboardPage />} />
        <Route path="/app/modules/create" element={<p>create module</p>} />
        <Route
          path="/app/modules/:moduleId/edit"
          element={<p>flash editor</p>}
        />
        <Route
          path="/app/modules/:moduleId/quiz-edit"
          element={<p>quiz editor</p>}
        />
        <Route
          path="/app/modules/:moduleId/flash-study"
          element={<p>flash study</p>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    resetAuthState();
    authState.user = publicUser('USER');
    vi.mocked(fetchModuleList).mockReset();
    vi.mocked(fetchStudySetList).mockReset();
    vi.mocked(deleteModuleById).mockReset();
    vi.mocked(fetchStudySetList).mockResolvedValue([]);
    vi.mocked(fetchQuizAssignmentList).mockReset();
    vi.mocked(fetchQuizAssignmentList).mockResolvedValue([]);
  });

  it('показывает пустую библиотеку', async () => {
    vi.mocked(fetchModuleList).mockResolvedValue([]);
    renderDashboard();
    expect(await screen.findByText('The library is empty')).toBeInTheDocument();
    expect(screen.getByText('No sets yet')).toBeInTheDocument();
  });

  it('открывает редактор своей карточки и удаляет модуль', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModuleList).mockResolvedValue([
      moduleListItem({
        id: 'mod-1',
        title: 'Biology cards',
        type: 'FLASHCARD',
        cardCount: 2,
      }),
    ]);
    vi.mocked(deleteModuleById).mockResolvedValue(undefined);
    renderDashboard();

    expect(await screen.findByText('Biology cards')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Biology cards/i }));
    expect(await screen.findByText('flash editor')).toBeInTheDocument();
  });

  it('удаляет свой модуль из списка', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModuleList)
      .mockResolvedValueOnce([
        moduleListItem({
          id: 'mod-1',
          title: 'Biology cards',
          type: 'FLASHCARD',
          cardCount: 2,
        }),
      ])
      .mockResolvedValueOnce([]);
    vi.mocked(deleteModuleById).mockResolvedValue(undefined);
    renderDashboard();

    await screen.findByText('Biology cards');
    await user.click(screen.getByRole('button', { name: 'Delete module' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Delete module' }),
    );
    expect(deleteModuleById).toHaveBeenCalledWith('mod-1');
    expect(await screen.findByText('The library is empty')).toBeInTheDocument();
  });

  it('ведёт к созданию модуля', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModuleList).mockResolvedValue([]);
    renderDashboard();
    await screen.findByText('The library is empty');
    await user.click(screen.getByRole('button', { name: 'Create module' }));
    expect(await screen.findByText('create module')).toBeInTheDocument();
  });
});
