import { createFlashcardSession, fetchModuleById } from '@/entities/module';
import { moduleCard, moduleDetail } from '@/shared/test/moduleFixtures';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { FlashcardPlayer } from './FlashcardPlayer';

vi.mock('react-hot-toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>(
      'react-router-dom',
    );
  return {
    ...actual,
    useBlocker: () => ({
      state: 'unblocked',
      reset: vi.fn(),
      proceed: vi.fn(),
    }),
  };
});

vi.mock('@/entities/module', async () => {
  const actual =
    await vi.importActual<typeof import('@/entities/module')>(
      '@/entities/module',
    );
  return {
    ...actual,
    fetchModuleById: vi.fn(),
    createFlashcardSession: vi.fn(),
  };
});

function renderPlayer() {
  return renderWithI18n(
    <MemoryRouter initialEntries={['/app/modules/mod-1/flash-study']}>
      <Routes>
        <Route
          path="/app/modules/:moduleId/flash-study"
          element={<FlashcardPlayer />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('FlashcardPlayer', () => {
  beforeEach(() => {
    localStorage.setItem('quizo:flash-shuffle:mod-1', '0');
    vi.mocked(fetchModuleById).mockReset();
    vi.mocked(createFlashcardSession).mockReset();
    vi.mocked(createFlashcardSession).mockResolvedValue({ id: 'session-1' });
    vi.mocked(fetchModuleById).mockResolvedValue(
      moduleDetail('FLASHCARD', {
        cards: [
          moduleCard({ id: 'c1', question: 'Term', answer: 'Definition' }),
          moduleCard({
            id: 'c2',
            question: 'Next term',
            answer: 'Next answer',
            orderIndex: 1,
          }),
        ],
      }),
    );
  });

  it('переворачивает карточку, отмечает «не знал» и «знал» и сохраняет итог', async () => {
    const user = userEvent.setup();
    renderPlayer();

    expect(await screen.findByText('Term')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    expect(screen.getByText('Definition')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: "Didn't know" }));

    expect(await screen.findByText('Next term')).toBeInTheDocument();
    expect(screen.getByText(/1 Unknown/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    await user.click(screen.getByRole('button', { name: 'I knew it' }));

    expect(await screen.findByText('Study complete')).toBeInTheDocument();
    expect(screen.getByText("Marked as: Didn't know")).toBeInTheDocument();
    expect(createFlashcardSession).toHaveBeenCalledWith('mod-1', {
      totalCards: 2,
      knownCount: 1,
      unknownCount: 1,
    });
  });
});
