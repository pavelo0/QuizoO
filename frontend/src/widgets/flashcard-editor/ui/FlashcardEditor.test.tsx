import {
  createCard,
  deleteCard,
  fetchModuleById,
  updateCard,
} from '@/entities/module';
import { moduleCard, moduleDetail } from '@/shared/test/moduleFixtures';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { FlashcardEditor } from './FlashcardEditor';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('react-hot-toast', () => ({ toast, default: toast }));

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
    createCard: vi.fn(),
    updateCard: vi.fn(),
    deleteCard: vi.fn(),
    deleteModule: vi.fn(),
    updateModule: vi.fn(),
  };
});

function renderEditor() {
  return renderWithI18n(
    <MemoryRouter initialEntries={['/app/modules/mod-1/edit']}>
      <Routes>
        <Route
          path="/app/modules/:moduleId/edit"
          element={<FlashcardEditor />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('FlashcardEditor', () => {
  beforeEach(() => {
    toast.success.mockReset();
    toast.error.mockReset();
    vi.mocked(fetchModuleById).mockReset();
    vi.mocked(createCard).mockReset();
    vi.mocked(updateCard).mockReset();
    vi.mocked(deleteCard).mockReset();
    vi.mocked(fetchModuleById).mockResolvedValue(
      moduleDetail('FLASHCARD', { cards: [] }),
    );
  });

  it('добавляет карточку и отклоняет пустой вопрос', async () => {
    const user = userEvent.setup();
    vi.mocked(createCard).mockResolvedValue(
      moduleCard({
        id: 'card-1',
        question: 'Capital?',
        answer: 'Minsk',
        orderIndex: 0,
      }),
    );
    renderEditor();
    await screen.findByRole('button', { name: /Add new card/i });
    await user.click(screen.getByRole('button', { name: /Add new card/i }));
    const draft = screen.getByText('01').parentElement;
    if (!draft) throw new Error('draft missing');
    const fields = draft.querySelectorAll('input');
    await user.type(fields[0]!, 'Capital?');
    await user.click(screen.getByRole('searchbox'));
    expect(await screen.findByText('Enter an answer.')).toBeInTheDocument();

    await user.type(fields[1]!, 'Minsk');
    await user.click(screen.getByRole('searchbox'));
    expect(await screen.findByDisplayValue('Capital?')).toBeInTheDocument();
    expect(createCard).toHaveBeenCalledWith('mod-1', {
      question: 'Capital?',
      answer: 'Minsk',
      orderIndex: 0,
    });
  });

  it('правит и удаляет карточку', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchModuleById).mockResolvedValue(
      moduleDetail('FLASHCARD', {
        cards: [
          moduleCard({
            id: 'card-1',
            question: 'Capital?',
            answer: 'Minsk',
          }),
        ],
        cardCount: 1,
      }),
    );
    vi.mocked(updateCard).mockResolvedValue(
      moduleCard({
        id: 'card-1',
        question: 'Capital of Belarus?',
        answer: 'Minsk',
      }),
    );
    vi.mocked(deleteCard).mockResolvedValue(undefined);
    renderEditor();

    const question = await screen.findByDisplayValue('Capital?');
    await user.clear(question);
    await user.type(question, 'Capital of Belarus?');
    await user.click(screen.getByRole('searchbox'));
    expect(updateCard).toHaveBeenCalledWith('mod-1', 'card-1', {
      question: 'Capital of Belarus?',
      answer: 'Minsk',
    });

    await user.click(screen.getByRole('button', { name: 'Delete card' }));
    expect(deleteCard).toHaveBeenCalledWith('mod-1', 'card-1');
  });

  it('отклоняет битый JSON и импортирует карточки по порядку', async () => {
    const user = userEvent.setup();
    vi.mocked(createCard)
      .mockResolvedValueOnce(
        moduleCard({ id: 'a', question: 'First', answer: '1', orderIndex: 0 }),
      )
      .mockResolvedValueOnce(
        moduleCard({ id: 'b', question: 'Second', answer: '2', orderIndex: 1 }),
      );
    renderEditor();
    await screen.findByRole('button', { name: 'Import JSON' });
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    await user.upload(
      input,
      new File(['{'], 'broken.json', { type: 'application/json' }),
    );
    expect(toast.error).toHaveBeenCalledWith('Invalid JSON file.');

    await user.upload(
      input,
      new File(
        [
          JSON.stringify({
            formatVersion: 1,
            moduleType: 'FLASHCARD',
            cards: [
              { question: 'First', answer: '1' },
              { question: 'Second', answer: '2' },
            ],
          }),
        ],
        'cards.json',
        { type: 'application/json' },
      ),
    );

    expect(await screen.findByDisplayValue('First')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Second')).toBeInTheDocument();
    const questions = screen.getAllByDisplayValue(/First|Second/);
    expect(questions[0]).toHaveValue('First');
    expect(questions[1]).toHaveValue('Second');
  });
});
