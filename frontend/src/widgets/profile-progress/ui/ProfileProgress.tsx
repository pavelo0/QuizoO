import {
  fetchExperienceProfile,
  type AchievementId,
  type ExperienceProfile,
} from '@/entities/experience';
import { useI18n } from '@/shared/i18n/useI18n';
import { apiErrorMessage } from '@/shared/lib/apiErrorMessage';
import { cn } from '@/shared/lib/utils';
import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AchievementMark } from './AchievementMark';

const ACHIEVEMENT_ORDER: AchievementId[] = [
  'first-flashcard',
  'first-quiz',
  'first-retry',
  'first-assignment',
  'first-set',
  'five-studies',
  'perfect-quiz',
  'set-complete',
];

export function ProfileProgress() {
  const { t } = useI18n();
  const [profile, setProfile] = useState<ExperienceProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchExperienceProfile()
      .then((next) => {
        if (!cancelled) setProfile(next);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(apiErrorMessage(loadError));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error}
      </p>
    );
  }

  if (!profile) {
    return (
      <p className="text-sm text-(--text-secondary)" role="status">
        {t('common.loading')}
      </p>
    );
  }

  const byId = new Map(profile.achievements.map((item) => [item.id, item]));
  const levelWidth =
    profile.xpForLevel > 0
      ? Math.round((profile.xpIntoLevel / profile.xpForLevel) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-10">
      <section
        aria-labelledby="profile-level-title"
        className="rounded-3xl border border-(--border-default) bg-(--surface-color) px-6 py-6 sm:px-8 sm:py-7"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h2
              id="profile-level-title"
              className="text-sm font-medium text-(--text-secondary)"
            >
              {t('progress.levelLabel')}
            </h2>
            <p className="mt-2 font-(family-name:--font-syne) text-5xl font-extrabold tracking-[-0.04em] text-(--text-primary)">
              {profile.level}
            </p>
          </div>
          <p className="pb-1 text-base font-semibold text-(--text-primary)">
            {t('progress.xpTotal', { xp: profile.xp })}
          </p>
        </div>
        <div
          className="mt-6 h-2 overflow-hidden rounded-full bg-(--bg-color)"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={profile.xpForLevel}
          aria-valuenow={profile.xpIntoLevel}
          aria-label={t('progress.levelBar')}
        >
          <div
            className="h-full rounded-full bg-(--primary-accent)"
            style={{ width: `${levelWidth}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-(--text-secondary)">
          {t('progress.levelHint', {
            into: profile.xpIntoLevel,
            span: profile.xpForLevel,
          })}
        </p>
      </section>

      <section aria-labelledby="profile-achievements-title">
        <h2
          id="profile-achievements-title"
          className="font-(family-name:--font-syne) text-lg font-bold text-(--text-primary)"
        >
          {t('progress.achievements')}
        </h2>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:gap-6">
          {ACHIEVEMENT_ORDER.map((id) => {
            const item = byId.get(id);
            const earned = item?.earned ?? false;
            const current = item?.current ?? 0;
            const target = item?.target ?? 1;
            const ratio =
              target > 0
                ? Math.min(100, Math.round((current / target) * 100))
                : 0;
            const title = t(`progress.achievements.${id}.title`);
            return (
              <li
                key={id}
                className={cn(
                  'landing-card flex gap-4 rounded-2xl border p-4',
                  earned
                    ? 'border-(--primary-accent)/35 bg-(--blue-tint)'
                    : 'border-(--border-default) bg-(--surface-color)',
                )}
              >
                <span className="shrink-0">
                  <AchievementMark id={id} earned={earned} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-(--text-primary)">
                      {title}
                    </p>
                    {earned ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-(--primary-accent) px-2 py-0.5 text-[11px] leading-none font-semibold text-white">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                        {t('progress.earned')}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm leading-snug text-(--text-secondary)">
                    {t(`progress.achievements.${id}.hint`)}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <div
                      className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-(--border-default)"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={target}
                      aria-valuenow={Math.min(current, target)}
                      aria-label={title}
                    >
                      <div
                        className="h-full rounded-full bg-(--primary-accent)"
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-(--text-secondary)">
                      {t('progress.progressCount', { current, target })}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
