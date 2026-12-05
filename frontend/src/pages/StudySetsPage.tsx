import { fetchStudySetList, type StudySetSummary } from '@/entities/study-set';
import { apiErrorMessage } from '@/shared/lib/apiErrorMessage';
import { useI18n } from '@/shared/i18n/useI18n';
import { Button } from '@/shared/ui/button';
import { StudySetListSection } from '@/widgets/study-set-list';
import { useEffect, useState } from 'react';

export default function StudySetsPage() {
  const { t } = useI18n();
  const [reloadKey, setReloadKey] = useState(0);
  const [studySets, setStudySets] = useState<StudySetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    void (async () => {
      try {
        const setRows = await fetchStudySetList();
        if (cancelled) return;
        setStudySets(setRows);
      } catch (error) {
        if (!cancelled) setLoadError(apiErrorMessage(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div className="font-(family-name:--font-dm-sans)">
      {loadError ? (
        <div
          className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          <p>{loadError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : null}

      <StudySetListSection
        sets={studySets}
        loading={loading}
        onCreated={(created) =>
          setStudySets((current) => [created, ...current])
        }
      />
    </div>
  );
}
