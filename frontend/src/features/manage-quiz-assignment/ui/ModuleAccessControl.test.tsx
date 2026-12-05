import {
  createQuizAssignment,
  enableModuleAccess,
  fetchModuleAccess,
  reissueModuleAccess,
  updateQuizAssignmentDeadline,
  type QuizAssignmentSummary,
} from '@/entities/quiz-assignment';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ModuleAccessControl } from './ModuleAccessControl';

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
    createQuizAssignment: vi.fn(),
    enableModuleAccess: vi.fn(),
    fetchModuleAccess: vi.fn(),
    reissueModuleAccess: vi.fn(),
    revokeModuleAccess: vi.fn(),
    updateQuizAssignmentDeadline: vi.fn(),
  };
});

const live: QuizAssignmentSummary = {
  id: 'a1',
  code: 'AB23CD',
  moduleId: 'mod-1',
  moduleTitle: 'Demo quiz',
  deadline: new Date(Date.now() + 7 * 86_400_000).toISOString(),
  createdAt: '2026-11-01T00:00:00.000Z',
  attemptCount: 0,
  closed: false,
  closedReason: null,
};

describe('ModuleAccessControl', () => {
  beforeEach(() => {
    toast.success.mockReset();
    toast.error.mockReset();
    vi.mocked(createQuizAssignment).mockReset();
    vi.mocked(enableModuleAccess).mockReset();
    vi.mocked(fetchModuleAccess).mockReset();
    vi.mocked(reissueModuleAccess).mockReset();
    vi.mocked(updateQuizAssignmentDeadline).mockReset();
  });

  it('включает один код и не создаёт второй повторным кликом по сроку', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModuleAccess).mockResolvedValue({
      supported: true,
      assignment: null,
    });
    vi.mocked(enableModuleAccess).mockResolvedValue(live);

    renderWithI18n(<ModuleAccessControl moduleId="mod-1" questionCount={1} />);

    const toggle = await screen.findByRole('switch');
    expect(toggle).toBeEnabled();
    await user.click(toggle);

    expect(enableModuleAccess).toHaveBeenCalledTimes(1);
    expect(createQuizAssignment).not.toHaveBeenCalled();
    expect(await screen.findByText('AB23CD')).toBeInTheDocument();
    expect(screen.getByText(/A new code is not issued/)).toBeInTheDocument();

    vi.mocked(updateQuizAssignmentDeadline).mockResolvedValue({
      ...live,
      deadline: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await user.selectOptions(screen.getByRole('combobox'), '1');

    expect(updateQuizAssignmentDeadline).toHaveBeenCalledWith(
      'a1',
      expect.any(String),
    );
    expect(createQuizAssignment).not.toHaveBeenCalled();
    expect(enableModuleAccess).toHaveBeenCalledTimes(1);
  });

  it('кнопка «Новый код» заменяет текущий, а не дописывает ещё один', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModuleAccess).mockResolvedValue({
      supported: true,
      assignment: live,
    });
    vi.mocked(reissueModuleAccess).mockResolvedValue({
      ...live,
      id: 'a2',
      code: 'NEWCOD',
    });

    renderWithI18n(<ModuleAccessControl moduleId="mod-1" questionCount={1} />);

    expect(await screen.findByText('AB23CD')).toBeInTheDocument();
    expect(
      screen.getByText(/The previous code stops working right away/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New code' }));

    expect(reissueModuleAccess).toHaveBeenCalledTimes(1);
    expect(createQuizAssignment).not.toHaveBeenCalled();
    expect(await screen.findByText('NEWCOD')).toBeInTheDocument();
  });
});
