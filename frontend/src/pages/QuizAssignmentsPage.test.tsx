import {
  fetchQuizAssignmentList,
  fetchSavedQuizAssignments,
  type QuizAssignmentSummary,
  type SavedQuizAssignment,
} from '@/entities/quiz-assignment';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import QuizAssignmentsPage from './QuizAssignmentsPage';

vi.mock('@/entities/quiz-assignment', async () => {
  const actual = await vi.importActual<
    typeof import('@/entities/quiz-assignment')
  >('@/entities/quiz-assignment');
  return {
    ...actual,
    fetchQuizAssignmentList: vi.fn(),
    fetchSavedQuizAssignments: vi.fn(),
  };
});

const assignment: QuizAssignmentSummary = {
  id: 'job-1',
  code: 'AB23CD',
  moduleId: 'mod-1',
  moduleTitle: 'Biology quiz',
  deadline: '2026-12-31T18:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  attemptCount: 2,
  closed: false,
};

const savedLive: SavedQuizAssignment = {
  id: 'saved-live',
  code: 'LIVE01',
  moduleId: 'mod-live',
  moduleTitle:
    'Demo 7: a very long module title that would otherwise stretch this tile',
  moduleType: 'QUIZ',
  ownerName: 'Pavel Melnik',
  deadline: '2099-01-01T00:00:00.000Z',
  questionCount: 4,
  itemCount: 4,
  closed: false,
  closedReason: null,
  savedAt: '2026-01-02T00:00:00.000Z',
};

const savedDead: SavedQuizAssignment = {
  id: 'saved-dead',
  code: 'DEAD01',
  moduleId: 'mod-dead',
  moduleTitle: 'Demo 3: cards and quizzes',
  moduleType: 'QUIZ',
  ownerName: 'Pavel Melnik',
  deadline: '2020-01-01T00:00:00.000Z',
  questionCount: 2,
  itemCount: 2,
  closed: true,
  closedReason: 'revoked',
  savedAt: '2026-01-03T00:00:00.000Z',
};

function renderPage() {
  return renderWithI18n(
    <MemoryRouter initialEntries={['/app/assignments']}>
      <Routes>
        <Route path="/app/assignments" element={<QuizAssignmentsPage />} />
        <Route
          path="/app/assignments/:assignmentId"
          element={<p>assignment journal</p>}
        />
        <Route
          path="/app/modules/:moduleId/quiz-study"
          element={<p>quiz study</p>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

function cardOf(title: HTMLElement) {
  const card = title.closest('[data-slot="card"]');
  if (!card) throw new Error('card not found');
  return card;
}

describe('QuizAssignmentsPage', () => {
  beforeEach(() => {
    vi.mocked(fetchQuizAssignmentList).mockReset();
    vi.mocked(fetchSavedQuizAssignments).mockReset();
    vi.mocked(fetchQuizAssignmentList).mockResolvedValue([]);
    vi.mocked(fetchSavedQuizAssignments).mockResolvedValue([]);
  });

  it('показывает пустой список, заголовок и вход по коду', async () => {
    renderPage();
    expect(await screen.findByText('No assignments yet')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Turn on “Others can open this module” in a quiz. The code shows up here.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Quiz assignments' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'About assignments' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'A code is created in the module when you turn access on.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Join with code' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'New assignment' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Deadline')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'My Modules' }),
    ).not.toBeInTheDocument();
  });

  it('открывает журнал занятия', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchQuizAssignmentList).mockResolvedValue([assignment]);
    renderPage();
    await user.click(
      await screen.findByRole('link', { name: /Biology quiz/i }),
    );
    expect(await screen.findByText('assignment journal')).toBeInTheDocument();
  });

  it('рисует плитки как модули и не даёт начать по мёртвому коду', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchQuizAssignmentList).mockResolvedValue([assignment]);
    vi.mocked(fetchSavedQuizAssignments).mockResolvedValue([
      savedLive,
      savedDead,
    ]);
    renderPage();

    const titles = await screen.findAllByRole('heading', { level: 3 });
    expect(titles.map((title) => title.textContent)).toEqual([
      savedLive.moduleTitle,
      savedDead.moduleTitle,
      assignment.moduleTitle,
    ]);
    for (const title of titles) {
      expect(title).toHaveClass('line-clamp-3', 'min-h-[5.25rem]');
      const card = cardOf(title);
      expect(card).toHaveClass(
        'landing-card',
        'h-full',
        'min-h-[290px]',
        'flex-col',
      );
    }

    expect(screen.getByText('AB23CD')).toBeInTheDocument();
    expect(screen.getByText('2 attempts')).toBeInTheDocument();
    expect(screen.getAllByText('Quiz').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('By Pavel Melnik')).toHaveLength(2);
    expect(screen.getByText('This code no longer works')).toBeInTheDocument();
    expect(screen.queryByText(/questions/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /delete/i }),
    ).not.toBeInTheDocument();

    const liveCard = cardOf(
      screen.getByRole('heading', { name: savedLive.moduleTitle }),
    );
    const deadCard = cardOf(
      screen.getByRole('heading', { name: savedDead.moduleTitle }),
    );
    expect(liveCard.querySelector('a[href*="quiz-study"]')).toHaveClass(
      'mt-auto',
    );
    expect(deadCard.querySelector('a[href*="quiz-study"]')).toBeNull();

    await user.click(screen.getByRole('link', { name: 'Start' }));
    expect(await screen.findByText('quiz study')).toBeInTheDocument();
  });
});
