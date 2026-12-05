import {
  fetchQuizAssignmentList,
  fetchSavedQuizAssignments,
  type QuizAssignmentSummary,
  type SavedQuizAssignment,
} from '@/entities/quiz-assignment';
import { apiErrorMessage } from '@/shared/lib/apiErrorMessage';
import { useI18n } from '@/shared/i18n/useI18n';
import { Button } from '@/shared/ui/button';
import { QuizAssignmentListSection } from '@/widgets/quiz-assignment-list';
import { useEffect, useState } from 'react';

export default function QuizAssignmentsPage() {
  const { t } = useI18n();
  const [reloadKey, setReloadKey] = useState(0);
  const [assignments, setAssignments] = useState<QuizAssignmentSummary[]>([]);
  const [saved, setSaved] = useState<SavedQuizAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    void (async () => {
      try {
        const [assignmentRows, savedRows] = await Promise.all([
          fetchQuizAssignmentList(),
          fetchSavedQuizAssignments(),
        ]);
        if (cancelled) return;
        setAssignments(assignmentRows);
        setSaved(savedRows);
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

      <QuizAssignmentListSection
        assignments={assignments}
        saved={saved}
        loading={loading}
      />
    </div>
  );
}
