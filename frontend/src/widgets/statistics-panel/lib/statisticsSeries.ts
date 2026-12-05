import type { ModuleSessionActivity } from '@/entities/module';
import type { SessionsRange } from '@/entities/session';

export type ActivityPoint = {
  key: string;
  label: string;
  cards: number;
  quizzes: number;
};

export type AccuracyPoint = {
  key: string;
  label: string;
  score: number | null;
};

function startOfLocalDay(input: Date) {
  return new Date(input.getFullYear(), input.getMonth(), input.getDate());
}

function startOfWeek(input: Date) {
  const day = startOfLocalDay(input);
  const weekday = day.getDay();
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  day.setDate(day.getDate() - mondayOffset);
  return day;
}

function isoDate(day: Date) {
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}`;
}

function addDays(day: Date, count: number) {
  const next = new Date(day);
  next.setDate(next.getDate() + count);
  return next;
}

export function formatBucketLabel(day: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  }).format(day);
}

function eachDay(from: Date, to: Date) {
  const days: Date[] = [];
  for (
    let cursor = startOfLocalDay(from);
    cursor <= to;
    cursor = addDays(cursor, 1)
  ) {
    days.push(cursor);
  }
  return days;
}

function eachWeek(from: Date, to: Date) {
  const weeks: Date[] = [];
  for (
    let cursor = startOfWeek(from);
    cursor <= to;
    cursor = addDays(cursor, 7)
  ) {
    weeks.push(cursor);
  }
  return weeks;
}

export function buildActivityPoints(
  sessions: ModuleSessionActivity[],
  range: SessionsRange,
  locale: string,
  now = new Date(),
): ActivityPoint[] {
  const today = startOfLocalDay(now);
  const buckets = new Map<string, ActivityPoint>();

  if (range === '7d') {
    for (const day of eachDay(addDays(today, -6), today)) {
      const key = isoDate(day);
      buckets.set(key, {
        key,
        label: formatBucketLabel(day, locale),
        cards: 0,
        quizzes: 0,
      });
    }
  } else {
    const earliest = sessions.reduce<Date | null>((min, session) => {
      const at = new Date(session.at);
      if (!min || at < min) return at;
      return min;
    }, null);
    const from =
      range === '30d'
        ? addDays(today, -29)
        : earliest
          ? startOfWeek(earliest)
          : today;
    for (const week of eachWeek(from, today)) {
      const key = isoDate(week);
      buckets.set(key, {
        key,
        label: formatBucketLabel(week, locale),
        cards: 0,
        quizzes: 0,
      });
    }
  }

  for (const session of sessions) {
    const at = new Date(session.at);
    const bucketDay = range === '7d' ? startOfLocalDay(at) : startOfWeek(at);
    const key = isoDate(bucketDay);
    const point = buckets.get(key);
    if (!point) continue;
    if (session.kind === 'FLASHCARD_SESSION') point.cards += 1;
    else point.quizzes += 1;
  }

  return Array.from(buckets.values());
}

export function buildAccuracyPoints(
  sessions: ModuleSessionActivity[],
  range: SessionsRange,
  locale: string,
  now = new Date(),
): AccuracyPoint[] {
  const today = startOfLocalDay(now);
  const quizSessions = sessions.filter((row) => row.kind === 'QUIZ_SESSION');
  const earliest = quizSessions.reduce<Date | null>((min, session) => {
    const at = new Date(session.at);
    if (!min || at < min) return at;
    return min;
  }, null);
  const from =
    range === '7d'
      ? addDays(today, -6)
      : range === '30d'
        ? addDays(today, -29)
        : earliest
          ? startOfWeek(earliest)
          : today;

  const totals = new Map<string, { total: number; count: number }>();
  for (const session of quizSessions) {
    if (session.kind !== 'QUIZ_SESSION') continue;
    const key = isoDate(startOfWeek(new Date(session.at)));
    const prev = totals.get(key);
    if (!prev) {
      totals.set(key, { total: session.scorePercent, count: 1 });
    } else {
      totals.set(key, {
        total: prev.total + session.scorePercent,
        count: prev.count + 1,
      });
    }
  }

  return eachWeek(from, today).map((week) => {
    const key = isoDate(week);
    const value = totals.get(key);
    return {
      key,
      label: formatBucketLabel(week, locale),
      score:
        value && value.count > 0
          ? Math.round((value.total / value.count) * 10) / 10
          : null,
    };
  });
}

export function hasActivity(points: ActivityPoint[]) {
  return points.some((point) => point.cards + point.quizzes > 0);
}

export function hasAccuracy(points: AccuracyPoint[]) {
  return points.some((point) => point.score != null);
}
