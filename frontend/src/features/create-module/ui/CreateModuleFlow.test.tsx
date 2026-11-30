import { getOrCreateFlashcardDraftId } from '@/features/create-module/lib/flashcardModuleDraft';
import { getOrCreateQuizDraftId } from '@/features/create-module/lib/quizModuleDraft';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CreateModuleFlow } from './CreateModuleFlow';

vi.mock('@/features/create-module/lib/flashcardModuleDraft', () => ({
  getOrCreateFlashcardDraftId: vi.fn(),
  clearFlashcardDraftInflight: vi.fn(),
}));

vi.mock('@/features/create-module/lib/quizModuleDraft', () => ({
  getOrCreateQuizDraftId: vi.fn(),
  clearQuizDraftInflight: vi.fn(),
}));

function renderCreate(path = '/app/modules/create') {
  return renderWithI18n(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/modules/create" element={<CreateModuleFlow />} />
        <Route
          path="/app/modules/:moduleId/edit"
          element={<p>flash editor</p>}
        />
        <Route
          path="/app/modules/:moduleId/quiz-edit"
          element={<p>quiz editor</p>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('CreateModuleFlow', () => {
  beforeEach(() => {
    vi.mocked(getOrCreateFlashcardDraftId).mockReset();
    vi.mocked(getOrCreateQuizDraftId).mockReset();
  });

  it('создаёт черновик карточек', async () => {
    const user = userEvent.setup();
    vi.mocked(getOrCreateFlashcardDraftId).mockResolvedValue('flash-1');
    renderCreate();
    await user.click(
      screen.getByRole('button', { name: /Create Flashcards set/i }),
    );
    expect(await screen.findByText('flash editor')).toBeInTheDocument();
    expect(getOrCreateFlashcardDraftId).toHaveBeenCalled();
  });

  it('создаёт черновик квиза', async () => {
    const user = userEvent.setup();
    vi.mocked(getOrCreateQuizDraftId).mockResolvedValue('quiz-1');
    renderCreate();
    await user.click(screen.getByRole('button', { name: /Create Quiz/i }));
    expect(await screen.findByText('quiz editor')).toBeInTheDocument();
    expect(getOrCreateQuizDraftId).toHaveBeenCalled();
  });
});
