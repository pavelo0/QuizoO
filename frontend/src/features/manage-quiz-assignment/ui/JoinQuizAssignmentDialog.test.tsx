import { fetchQuizAssignmentByCode } from '@/entities/quiz-assignment';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { JoinQuizAssignmentDialog } from './JoinQuizAssignmentDialog';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('react-hot-toast', () => ({ toast, default: toast }));

vi.mock('@/entities/quiz-assignment', async () => {
  const actual = await vi.importActual<
    typeof import('@/entities/quiz-assignment')
  >('@/entities/quiz-assignment');
  return { ...actual, fetchQuizAssignmentByCode: vi.fn() };
});

function renderDialog() {
  return renderWithI18n(
    <MemoryRouter initialEntries={['/app/assignments']}>
      <Routes>
        <Route path="/app/assignments" element={<JoinQuizAssignmentDialog />} />
        <Route
          path="/app/assignments/join/:code"
          element={<p>module preview</p>}
        />
        <Route
          path="/app/modules/:moduleId/quiz-study"
          element={<p>quiz session</p>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('JoinQuizAssignmentDialog', () => {
  beforeEach(() => {
    toast.error.mockReset();
    vi.mocked(fetchQuizAssignmentByCode).mockReset();
  });

  it('открывает превью модуля, а не квиз', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchQuizAssignmentByCode).mockResolvedValue({
      id: 'a1',
      code: 'AB23CD',
      moduleId: 'm1',
      moduleTitle: 'Biology quiz',
      moduleType: 'QUIZ',
      ownerName: 'Ann',
      deadline: '2026-12-31T18:00:00.000Z',
      questionCount: 4,
      itemCount: 4,
      closed: false,
      closedReason: null,
      saved: false,
    });

    renderDialog();
    await user.click(screen.getByRole('button', { name: 'Join with code' }));
    await user.type(screen.getByLabelText('Code'), 'ab23cd');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText('module preview')).toBeInTheDocument();
    expect(screen.queryByText('quiz session')).not.toBeInTheDocument();
  });
});
