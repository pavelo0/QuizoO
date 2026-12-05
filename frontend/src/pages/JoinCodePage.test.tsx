import {
  fetchQuizAssignmentByCode,
  saveQuizAssignment,
  type QuizAssignmentJoin,
} from '@/entities/quiz-assignment';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import JoinCodePage from './JoinCodePage';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('react-hot-toast', () => ({ toast, default: toast }));

vi.mock('@/entities/quiz-assignment', async () => {
  const actual = await vi.importActual<
    typeof import('@/entities/quiz-assignment')
  >('@/entities/quiz-assignment');
  return {
    ...actual,
    fetchQuizAssignmentByCode: vi.fn(),
    saveQuizAssignment: vi.fn(),
  };
});

function preview(patch: Partial<QuizAssignmentJoin> = {}): QuizAssignmentJoin {
  return {
    id: 'a1',
    code: 'AB23CD',
    moduleId: 'm1',
    moduleTitle: 'Biology quiz',
    moduleType: 'QUIZ',
    ownerName: 'Ann',
    deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    questionCount: 4,
    itemCount: 4,
    closed: false,
    closedReason: null,
    saved: false,
    ...patch,
  };
}

function renderPreview() {
  return renderWithI18n(
    <MemoryRouter initialEntries={['/app/assignments/join/AB23CD']}>
      <Routes>
        <Route path="/app/assignments/join/:code" element={<JoinCodePage />} />
        <Route
          path="/app/modules/:moduleId/quiz-study"
          element={<p>quiz session</p>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('JoinCodePage', () => {
  beforeEach(() => {
    toast.success.mockReset();
    vi.mocked(fetchQuizAssignmentByCode).mockReset();
    vi.mocked(saveQuizAssignment).mockReset();
  });

  it('показывает модуль и только потом даёт начать', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchQuizAssignmentByCode).mockResolvedValue(preview());
    renderPreview();

    expect(
      await screen.findByRole('heading', { name: 'Biology quiz' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Quiz')).toBeInTheDocument();
    expect(screen.getByText('By Ann')).toBeInTheDocument();
    expect(screen.getByText('4 questions')).toBeInTheDocument();
    expect(screen.getByText(/\d+ d left/)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Start' }));
    expect(await screen.findByText('quiz session')).toBeInTheDocument();
  });

  it('не даёт начать, если срок кода истёк', async () => {
    vi.mocked(fetchQuizAssignmentByCode).mockResolvedValue(
      preview({
        closed: true,
        closedReason: 'deadline',
        deadline: '2020-01-01T00:00:00.000Z',
      }),
    );
    renderPreview();

    expect(
      await screen.findByText('This code has expired'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Start' }),
    ).not.toBeInTheDocument();
  });

  it('сохраняет модуль в коллекцию один раз', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchQuizAssignmentByCode).mockResolvedValue(preview());
    vi.mocked(saveQuizAssignment).mockResolvedValue(preview({ saved: true }));
    renderPreview();

    await user.click(
      await screen.findByRole('button', { name: 'Add to collection' }),
    );
    expect(saveQuizAssignment).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole('button', { name: 'In your collection' }),
    ).toBeDisabled();
  });
});
