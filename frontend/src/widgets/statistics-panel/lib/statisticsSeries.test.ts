import type { ModuleSessionActivity } from '@/entities/module';
import { describe, expect, it } from 'vitest';
import {
  buildAccuracyPoints,
  buildActivityPoints,
  hasAccuracy,
  hasActivity,
} from './statisticsSeries';

const now = new Date(2026, 11, 1, 15, 0, 0);

function quiz(at: string, scorePercent: number): ModuleSessionActivity {
  return {
    id: at,
    kind: 'QUIZ_SESSION',
    moduleId: 'mod',
    moduleTitle: 'Quiz',
    moduleType: 'QUIZ',
    at,
    scorePercent,
    correctCount: 1,
    totalQuestions: 2,
  };
}

function cards(at: string): ModuleSessionActivity {
  return {
    id: `c-${at}`,
    kind: 'FLASHCARD_SESSION',
    moduleId: 'mod',
    moduleTitle: 'Cards',
    moduleType: 'FLASHCARD',
    at,
    knownCount: 2,
    unknownCount: 1,
    totalCards: 3,
  };
}

describe('statisticsSeries', () => {
  it('считает попытки по неделям и оставляет пустые недели', () => {
    const points = buildActivityPoints(
      [cards('2026-11-18T10:00:00'), quiz('2026-11-20T10:00:00', 80)],
      '30d',
      'en',
      now,
    );
    expect(points.length).toBeGreaterThan(3);
    const busy = points.find((point) => point.cards + point.quizzes > 0);
    expect(busy).toMatchObject({ cards: 1, quizzes: 1 });
    expect(hasActivity(points)).toBe(true);
  });

  it('для семи дней строит дни, а средний балл — по неделям в процентах', () => {
    const activity = buildActivityPoints(
      [quiz('2026-12-01T10:00:00', 50), quiz('2026-12-01T12:00:00', 100)],
      '7d',
      'en',
      now,
    );
    expect(activity).toHaveLength(7);
    expect(activity[activity.length - 1]).toMatchObject({
      quizzes: 2,
      cards: 0,
    });

    const accuracy = buildAccuracyPoints(
      [quiz('2026-12-01T10:00:00', 50), quiz('2026-12-01T12:00:00', 100)],
      '7d',
      'en',
      now,
    );
    expect(hasAccuracy(accuracy)).toBe(true);
    expect(accuracy[accuracy.length - 1]?.score).toBe(75);
  });
});
