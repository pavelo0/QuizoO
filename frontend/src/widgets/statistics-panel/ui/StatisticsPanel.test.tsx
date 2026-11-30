import {
  fetchModuleList,
  fetchModulesDashboardSummary,
  fetchRecentModuleActivity,
} from '@/entities/module';
import { moduleListItem } from '@/shared/test/moduleFixtures';
import { renderWithProviders } from '@/shared/test/render';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatisticsPanel } from './StatisticsPanel';

vi.mock('@/entities/module', async () => {
  const actual =
    await vi.importActual<typeof import('@/entities/module')>(
      '@/entities/module',
    );
  return {
    ...actual,
    fetchModuleList: vi.fn(),
    fetchModulesDashboardSummary: vi.fn(),
    fetchRecentModuleActivity: vi.fn(),
  };
});

const summary = {
  totalModules: 1,
  activeModules: 1,
  cardsStudied: 4,
  averageQuizScore: 80,
};

describe('StatisticsPanel', () => {
  beforeEach(() => {
    vi.mocked(fetchModuleList).mockReset();
    vi.mocked(fetchModulesDashboardSummary).mockReset();
    vi.mocked(fetchRecentModuleActivity).mockReset();
    vi.mocked(fetchModulesDashboardSummary).mockResolvedValue(summary);
    vi.mocked(fetchModuleList).mockResolvedValue([
      moduleListItem({
        id: 'mod-1',
        title: 'Biology cards',
        type: 'FLASHCARD',
      }),
    ]);
  });

  it('показывает пустой список прохождений', async () => {
    vi.mocked(fetchRecentModuleActivity).mockResolvedValue({
      items: [],
      nextCursor: null,
    });
    renderWithProviders(<StatisticsPanel />);
    expect(await screen.findByText('Statistics')).toBeInTheDocument();
    expect(
      await screen.findByText('No attempts found for this filter.'),
    ).toBeInTheDocument();
  });

  it('показывает сессию модуля', async () => {
    vi.mocked(fetchRecentModuleActivity).mockResolvedValue({
      items: [
        {
          id: 's1',
          kind: 'QUIZ_SESSION',
          moduleId: 'mod-1',
          moduleTitle: 'Biology quiz',
          moduleType: 'QUIZ',
          at: new Date().toISOString(),
          scorePercent: 80,
          correctCount: 4,
          totalQuestions: 5,
        },
      ],
      nextCursor: null,
    });
    renderWithProviders(<StatisticsPanel />);
    expect((await screen.findAllByText('Biology quiz')).length).toBeGreaterThan(
      0,
    );
  });
});
