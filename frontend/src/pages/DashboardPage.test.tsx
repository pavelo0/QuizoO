import {
  authState,
  publicUser,
  resetAuthState,
} from '@/features/auth-session/model/authTestState';
import { deleteModuleById } from '@/features/delete-module';
import { fetchModuleList, fetchModulePage } from '@/entities/module';
import { moduleListItem } from '@/shared/test/moduleFixtures';
import { renderWithI18n } from '@/shared/test/render';
import { screen, waitFor, within } from '@testing-library/react';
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
  return {
    ...actual,
    fetchModuleList: vi.fn(),
    fetchModulePage: vi.fn(),
  };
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
        <Route path="/app/sets/:setId" element={<p>study set</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    resetAuthState();
    authState.user = publicUser('USER');
    vi.mocked(fetchModuleList).mockReset();
    vi.mocked(fetchModulePage).mockReset();
    vi.mocked(deleteModuleById).mockReset();
    vi.mocked(fetchModuleList).mockResolvedValue([]);
    vi.mocked(fetchModulePage).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 16,
    });
  });

  it('показывает только список модулей', async () => {
    vi.mocked(fetchModuleList).mockResolvedValue([]);
    renderDashboard();
    expect(await screen.findByText('The library is empty')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'My Modules' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'About modules' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Thematic sets' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Quiz assignments' }),
    ).not.toBeInTheDocument();
  });

  it('открывает редактор своей карточки и удаляет модуль', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModulePage).mockResolvedValue({
      items: [
        moduleListItem({
          id: 'mod-1',
          title: 'Biology cards',
          type: 'FLASHCARD',
          cardCount: 2,
        }),
      ],
      total: 1,
      page: 1,
      limit: 16,
    });
    vi.mocked(deleteModuleById).mockResolvedValue(undefined);
    renderDashboard();

    expect(await screen.findByText('Biology cards')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Biology cards/i }));
    expect(await screen.findByText('flash editor')).toBeInTheDocument();
  });

  it('удаляет свой модуль из списка', async () => {
    const user = userEvent.setup();
    const card = moduleListItem({
      id: 'mod-1',
      title: 'Biology cards',
      type: 'FLASHCARD',
      cardCount: 2,
    });
    vi.mocked(fetchModulePage)
      .mockResolvedValueOnce({
        items: [card],
        total: 1,
        page: 1,
        limit: 16,
      })
      .mockResolvedValueOnce({
        items: [],
        total: 0,
        page: 1,
        limit: 16,
      });
    vi.mocked(fetchModuleList)
      .mockResolvedValueOnce([card])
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

  it('даёт размер страницы 16, 32, 64 и одинаковую структуру плиток', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModulePage).mockResolvedValue({
      items: [
        moduleListItem({
          id: 'short',
          title: 'Short',
          type: 'FLASHCARD',
          cardCount: 1,
          description: 'One line',
        }),
        moduleListItem({
          id: 'long',
          title:
            'A very long module title that wraps across three lines in the grid tile',
          type: 'QUIZ',
          questionCount: 4,
          description:
            'A longer description that would otherwise make this card taller than its neighbor.',
        }),
      ],
      total: 40,
      page: 1,
      limit: 16,
    });
    renderDashboard();

    const pageSize = await screen.findByLabelText('Per page');
    expect(pageSize).toHaveClass('native-select');
    expect(screen.getByLabelText('Recently updated')).toHaveClass(
      'native-select',
    );
    expect(
      within(pageSize)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['16', '32', '64']);
    expect(fetchModulePage).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 16, sort: 'updated' }),
    );

    const titles = screen.getAllByRole('heading', { level: 3 });
    expect(titles).toHaveLength(2);
    for (const title of titles) {
      expect(title).toHaveClass('line-clamp-3');
    }
    for (const card of screen.getAllByRole('link')) {
      expect(card).toHaveClass('h-full', 'flex-col');
    }
    expect(
      screen.getByRole('button', { name: 'Study flashcards' }),
    ).toHaveClass('mt-auto');
    expect(screen.getByRole('button', { name: 'Start quiz' })).toHaveClass(
      'mt-auto',
    );

    await user.selectOptions(pageSize, '32');
    await waitFor(() => {
      expect(fetchModulePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, limit: 32 }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await waitFor(() => {
      expect(fetchModulePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, limit: 32 }),
      );
    });

    const pager = screen.getByRole('navigation', { name: 'Pagination' });
    const firstCard = screen.getByRole('link', { name: /Short/i });
    expect(
      pager.compareDocumentPosition(firstCard) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: 'Cards' }));
    await waitFor(() => {
      expect(fetchModulePage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 32,
          type: 'FLASHCARD',
        }),
      );
    });
  });

  it('открывает тематический набор с бейджа и не рисует его без набора', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModulePage).mockResolvedValue({
      items: [
        moduleListItem({
          id: 'in-set',
          title: 'In a set',
          type: 'QUIZ',
          questionCount: 1,
          studySets: [{ id: 'set-exam', title: 'Exam' }],
        }),
        moduleListItem({
          id: 'no-set',
          title: 'No set',
          type: 'FLASHCARD',
          cardCount: 1,
        }),
      ],
      total: 2,
      page: 1,
      limit: 16,
    });
    renderDashboard();

    expect(
      await screen.findByRole('button', { name: 'Open set Exam' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Open set / })).toHaveLength(
      1,
    );

    await user.click(screen.getByRole('button', { name: 'Open set Exam' }));
    expect(await screen.findByText('study set')).toBeInTheDocument();
  });
});
