import { fetchStudySetList, type StudySetSummary } from '@/entities/study-set';
import { renderWithI18n } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import StudySetsPage from './StudySetsPage';

vi.mock('@/entities/study-set', async () => {
  const actual = await vi.importActual<typeof import('@/entities/study-set')>(
    '@/entities/study-set',
  );
  return { ...actual, fetchStudySetList: vi.fn() };
});

const set: StudySetSummary = {
  id: 'set-1',
  title: 'Biology exam',
  moduleCount: 2,
  studiedCount: 1,
  progress: 50,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
};

function renderPage(path = '/app/sets') {
  return renderWithI18n(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/sets" element={<StudySetsPage />} />
        <Route path="/app/sets/:setId" element={<p>set page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('StudySetsPage', () => {
  beforeEach(() => {
    vi.mocked(fetchStudySetList).mockReset();
    vi.mocked(fetchStudySetList).mockResolvedValue([]);
  });

  it('показывает пустой список, заголовок и подсказку', async () => {
    renderPage();
    expect(await screen.findByText('No sets yet')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Thematic sets' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'About sets' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New set' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'My Modules' }),
    ).not.toBeInTheDocument();
  });

  it('открывает набор', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchStudySetList).mockResolvedValue([set]);
    renderPage();
    await user.click(
      await screen.findByRole('link', { name: /Biology exam/i }),
    );
    expect(await screen.findByText('set page')).toBeInTheDocument();
  });
});
