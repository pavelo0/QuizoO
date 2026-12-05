import {
  ASSIGNMENT_CODE_LENGTH,
  fetchQuizAssignmentByCode,
  normalizeAssignmentCode,
  quizStudyPath,
  saveQuizAssignment,
  timeLeftLabel,
  type QuizAssignmentJoin,
} from '@/entities/quiz-assignment';
import { useI18n } from '@/shared/i18n/useI18n';
import { apiErrorMessage, apiErrorText } from '@/shared/lib/apiErrorMessage';
import axios from 'axios';
import { BackLink } from '@/shared/ui/back-link';
import { Button } from '@/shared/ui/button';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';

export default function JoinCodePage() {
  const { code: rawCode } = useParams();
  const code = normalizeAssignmentCode(rawCode ?? '');
  const { t } = useI18n();
  const [preview, setPreview] = useState<QuizAssignmentJoin | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (code.length !== ASSIGNMENT_CODE_LENGTH) {
      setPreview(null);
      setMissing(true);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setMissing(false);
    setError(null);
    void (async () => {
      try {
        const found = await fetchQuizAssignmentByCode(code);
        if (!cancelled) setPreview(found);
      } catch (loadError) {
        if (cancelled) return;
        setPreview(null);
        if (
          axios.isAxiosError(loadError) &&
          loadError.response?.status === 404
        ) {
          setMissing(true);
        } else {
          setError(apiErrorMessage(loadError));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const save = async () => {
    if (!preview || preview.saved || saving) return;
    setSaving(true);
    try {
      const saved = await saveQuizAssignment(preview.id);
      setPreview(saved);
      toast.success(t('assignments.saved'));
    } catch (saveError) {
      toast.error(apiErrorText(saveError, t));
    } finally {
      setSaving(false);
    }
  };

  const kindLabel =
    preview?.moduleType === 'FLASHCARD'
      ? t('assignments.kindCards')
      : t('assignments.kindQuiz');
  const countLabel = preview
    ? preview.moduleType === 'FLASHCARD'
      ? t('assignments.cardCount', { count: preview.itemCount })
      : t('assignments.questionCount', { count: preview.itemCount })
    : '';
  const closedCopy =
    preview?.closedReason === 'revoked'
      ? t('assignments.codeRevoked')
      : t('assignments.codeExpired');
  const canStart =
    preview != null && !preview.closed && preview.moduleType === 'QUIZ';

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8 sm:px-6">
      <BackLink to="/app/assignments">
        {t('assignments.backToAssignments')}
      </BackLink>
      {loading ? (
        <div
          className="h-64 rounded-[20px] bg-(--border-default)/40"
          role="status"
          aria-label={t('common.loading')}
        />
      ) : missing || !preview ? (
        <section className="landing-rise rounded-[20px] border border-(--border-default) bg-(--surface-color) px-6 py-10 text-center">
          <h1 className="font-(family-name:--font-syne) text-2xl font-extrabold tracking-[-0.03em]">
            {t('assignments.previewTitle')}
          </h1>
          <p className="mt-3 text-sm text-(--text-secondary)">
            {error ?? t('assignments.codeMissing')}
          </p>
        </section>
      ) : (
        <article className="landing-card landing-rise rounded-[20px] border border-(--border-default) bg-(--surface-color) p-6 sm:p-8">
          <p className="text-xs font-bold tracking-[0.16em] text-(--text-secondary) uppercase">
            {kindLabel}
          </p>
          <h1 className="mt-2 font-(family-name:--font-syne) text-3xl font-extrabold tracking-[-0.03em] text-(--text-primary)">
            {preview.moduleTitle}
          </h1>
          <ul className="mt-5 grid gap-2 text-sm text-(--text-secondary)">
            <li>{t('assignments.owner', { name: preview.ownerName })}</li>
            <li>{countLabel}</li>
            <li>
              {preview.closed ? closedCopy : timeLeftLabel(preview.deadline, t)}
            </li>
          </ul>
          <div className="landing-rise landing-d1 mt-7 flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outlineSoft"
              size="outlineCompact"
              disabled={preview.saved || saving}
              onClick={() => void save()}
            >
              {preview.saved
                ? t('assignments.inCollection')
                : saving
                  ? t('common.saving')
                  : t('assignments.addToCollection')}
            </Button>
            {canStart ? (
              <Button variant="quiz" size="cta" asChild>
                <Link to={quizStudyPath(preview.moduleId, preview.id)}>
                  {t('assignments.start')}
                </Link>
              </Button>
            ) : null}
          </div>
        </article>
      )}
    </div>
  );
}
