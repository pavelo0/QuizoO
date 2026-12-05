type Translate = (
  key: string,
  vars?: Record<string, string | number>,
) => string;

export type TimeLeft =
  | { kind: 'expired' }
  | { kind: 'soon' }
  | { kind: 'minutes' | 'hours' | 'days'; count: number };

export function timeLeft(deadline: string, now = Date.now()): TimeLeft {
  const end = new Date(deadline).getTime();
  if (!Number.isFinite(end)) return { kind: 'expired' };
  const ms = end - now;
  if (ms <= 0) return { kind: 'expired' };
  if (ms < 60_000) return { kind: 'soon' };
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return { kind: 'minutes', count: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return { kind: 'hours', count: hours };
  return { kind: 'days', count: Math.floor(hours / 24) };
}

export function timeLeftLabel(
  deadline: string,
  t: Translate,
  now = Date.now(),
): string {
  const left = timeLeft(deadline, now);
  if (left.kind === 'expired') return t('assignments.codeExpired');
  if (left.kind === 'soon') return t('assignments.timeLeftSoon');
  if (left.kind === 'minutes') {
    return t('assignments.timeLeftMinutes', { count: left.count });
  }
  if (left.kind === 'hours') {
    return t('assignments.timeLeftHours', { count: left.count });
  }
  return t('assignments.timeLeftDays', { count: left.count });
}
