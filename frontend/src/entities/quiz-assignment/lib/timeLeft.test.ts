import { describe, expect, it } from 'vitest';
import { timeLeft } from './timeLeft';

describe('timeLeft', () => {
  const now = Date.parse('2026-12-01T12:00:00.000Z');

  it('считает дни до конца срока', () => {
    expect(timeLeft('2026-12-11T12:00:00.000Z', now)).toEqual({
      kind: 'days',
      count: 10,
    });
  });

  it('считает срок истёкшим', () => {
    expect(timeLeft('2020-01-01T00:00:00.000Z', now)).toEqual({
      kind: 'expired',
    });
  });
});
