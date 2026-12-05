import {
  enableModuleAccess,
  fetchModuleAccess,
  reissueModuleAccess,
  revokeModuleAccess,
  timeLeftLabel,
  updateQuizAssignmentDeadline,
  type QuizAssignmentSummary,
} from '@/entities/quiz-assignment';
import { useI18n } from '@/shared/i18n/useI18n';
import { apiErrorText } from '@/shared/lib/apiErrorMessage';
import { Button } from '@/shared/ui/button';
import { Switch } from '@/shared/ui/switch';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';

const LIFETIMES = [
  { id: '1', days: 1, labelKey: 'assignments.lifetime1' },
  { id: '3', days: 3, labelKey: 'assignments.lifetime3' },
  { id: '7', days: 7, labelKey: 'assignments.lifetime7' },
  { id: '30', days: 30, labelKey: 'assignments.lifetime30' },
] as const;

type LifetimeId = (typeof LIFETIMES)[number]['id'];

type ModuleAccessControlProps = {
  moduleId: string;
  questionCount: number;
};

function deadlineAfter(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function lifetimeDays(id: string) {
  return LIFETIMES.find((item) => item.id === id)?.days ?? 7;
}

function lifetimeFromDeadline(deadline: string): LifetimeId {
  const days =
    (new Date(deadline).getTime() - Date.now()) / (24 * 60 * 60 * 1000);
  let best: LifetimeId = '7';
  let bestGap = Number.POSITIVE_INFINITY;
  for (const item of LIFETIMES) {
    const gap = Math.abs(item.days - days);
    if (gap < bestGap) {
      bestGap = gap;
      best = item.id;
    }
  }
  return best;
}

export function ModuleAccessControl({
  moduleId,
  questionCount,
}: ModuleAccessControlProps) {
  const { t } = useI18n();
  const [assignment, setAssignment] = useState<QuizAssignmentSummary | null>(
    null,
  );
  const [supported, setSupported] = useState(true);
  const [lifetime, setLifetime] = useState<LifetimeId>('7');
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!moduleId) return;
    let cancelled = false;
    setReady(false);
    void (async () => {
      try {
        const access = await fetchModuleAccess(moduleId);
        if (cancelled) return;
        setSupported(access.supported);
        setAssignment(access.assignment);
        if (access.assignment && !access.assignment.closed) {
          setLifetime(lifetimeFromDeadline(access.assignment.deadline));
        }
      } catch (error) {
        if (!cancelled) toast.error(apiErrorText(error, t));
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [moduleId, t]);

  if (!supported) return null;

  const live = assignment != null && !assignment.closed;
  const needsQuestion = questionCount < 1;

  const enable = async () => {
    if (needsQuestion || live) return;
    setPending(true);
    try {
      const opened = await enableModuleAccess(
        moduleId,
        deadlineAfter(lifetimeDays(lifetime)),
      );
      setAssignment(opened);
      toast.success(t('assignments.accessEnabled'));
    } catch (error) {
      toast.error(apiErrorText(error, t));
    } finally {
      setPending(false);
    }
  };

  const disable = async () => {
    setPending(true);
    try {
      await revokeModuleAccess(moduleId);
      setAssignment(null);
      toast.success(t('assignments.accessDisabled'));
    } catch (error) {
      toast.error(apiErrorText(error, t));
    } finally {
      setPending(false);
    }
  };

  const changeLifetime = async (next: LifetimeId) => {
    const previous = lifetime;
    setLifetime(next);
    if (!live || !assignment) return;
    setPending(true);
    try {
      const updated = await updateQuizAssignmentDeadline(
        assignment.id,
        deadlineAfter(lifetimeDays(next)),
      );
      setAssignment(updated);
    } catch (error) {
      setLifetime(previous);
      toast.error(apiErrorText(error, t));
    } finally {
      setPending(false);
    }
  };

  const issueNewCode = async () => {
    if (!live || !assignment) return;
    setPending(true);
    try {
      const issued = await reissueModuleAccess(
        moduleId,
        deadlineAfter(lifetimeDays(lifetime)),
      );
      setAssignment(issued);
      toast.success(t('assignments.newCodeReady'));
    } catch (error) {
      toast.error(apiErrorText(error, t));
    } finally {
      setPending(false);
    }
  };

  const copyCode = async () => {
    if (!assignment) return;
    try {
      await navigator.clipboard.writeText(assignment.code);
      toast.success(t('assignments.copied'));
    } catch {
      toast.error(t('errors.generic'));
    }
  };

  return (
    <div className="landing-rise w-full rounded-2xl border border-(--border-default) bg-(--input-bg)/25 p-4">
      <div className="flex items-start justify-between gap-3">
        <p
          id="module-access-label"
          className="font-(family-name:--font-dm-sans) text-sm font-medium text-(--text-primary)"
        >
          {t('assignments.accessLabel')}
        </p>
        <Switch
          id="module-access"
          checked={live}
          disabled={!ready || pending || needsQuestion}
          aria-labelledby="module-access-label"
          onCheckedChange={(checked) => {
            if (checked) void enable();
            else void disable();
          }}
        />
      </div>
      <p className="mt-2 text-sm text-(--text-secondary)">
        {needsQuestion
          ? t('assignments.accessNeedQuestion')
          : live
            ? t('assignments.accessOn')
            : t('assignments.accessOff')}
      </p>
      <label className="mt-4 grid gap-1.5 text-sm text-(--text-secondary)">
        {live
          ? t('assignments.accessLifetimeEdit')
          : t('assignments.accessLifetime')}
        <select
          className="native-select h-10 w-full rounded-[10px] border border-(--border-default) text-sm text-(--text-primary)"
          value={lifetime}
          disabled={!ready || pending || needsQuestion}
          onChange={(event) => {
            const next = event.target.value;
            if (next === '1' || next === '3' || next === '7' || next === '30') {
              void changeLifetime(next);
            }
          }}
        >
          {LIFETIMES.map((item) => (
            <option key={item.id} value={item.id}>
              {t(item.labelKey)}
            </option>
          ))}
        </select>
      </label>
      {needsQuestion ? null : (
        <p className="mt-2 text-sm text-(--text-secondary)">
          {live
            ? t('assignments.accessLifetimeHint')
            : t('assignments.accessLifetimeOffHint')}
        </p>
      )}
      {live && assignment ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-(family-name:--font-syne) text-2xl tracking-[0.18em] text-(--text-primary)">
              {assignment.code}
            </p>
            <p className="mt-1 text-sm text-(--text-secondary)">
              {timeLeftLabel(assignment.deadline, t)}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            <Button
              type="button"
              variant="outlineSoft"
              className="h-10 shrink-0 rounded-xl px-3 text-sm"
              onClick={() => void copyCode()}
            >
              {t('assignments.copyCode')}
            </Button>
            <Button
              type="button"
              variant="outlineSoft"
              className="h-10 shrink-0 rounded-xl px-3 text-sm"
              disabled={pending}
              onClick={() => void issueNewCode()}
            >
              {t('assignments.newCode')}
            </Button>
          </div>
        </div>
      ) : null}
      {live && assignment ? (
        <p className="mt-2 text-sm text-(--text-secondary)">
          {t('assignments.newCodeHint')}
        </p>
      ) : null}
    </div>
  );
}
