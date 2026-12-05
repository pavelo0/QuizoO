import type {
  QuizAssignmentSummary,
  SavedQuizAssignment,
} from '@/entities/quiz-assignment';
import { JoinQuizAssignmentDialog } from '@/features/manage-quiz-assignment';
import { useI18n } from '@/shared/i18n/useI18n';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHead } from '@/shared/ui/page-head';
import { QuizAssignmentCard } from './QuizAssignmentCard';
import { SavedAssignmentCard } from './SavedAssignmentCard';

type QuizAssignmentListSectionProps = {
  assignments: QuizAssignmentSummary[];
  saved: SavedQuizAssignment[];
  loading: boolean;
};

export function QuizAssignmentListSection({
  assignments,
  saved,
  loading,
}: QuizAssignmentListSectionProps) {
  const { t } = useI18n();

  return (
    <section aria-labelledby="quiz-assignments-heading" className="mb-12">
      <PageHead
        id="quiz-assignments-heading"
        title={t('assignments.title')}
        hint={t('assignments.headingHint')}
        hintLabel={t('assignments.headingHintLabel')}
        subtitle={t('assignments.subtitle')}
        action={<JoinQuizAssignmentDialog />}
        className="mb-6"
      />
      {saved.length > 0 ? (
        <div className="landing-rise mb-10">
          <h2 className="font-(family-name:--font-syne) text-xl font-extrabold tracking-[-0.03em] text-(--text-primary)">
            {t('assignments.collectionTitle')}
          </h2>
          <p className="mt-1 mb-4 text-sm text-(--text-secondary)">
            {t('assignments.collectionHint')}
          </p>
          <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {saved.map((item) => (
              <SavedAssignmentCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ) : null}
      {loading && assignments.length === 0 && saved.length === 0 ? (
        <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2].map((key) => (
            <div
              key={key}
              className="h-[290px] animate-pulse rounded-[17px] bg-(--border-default)/50"
            />
          ))}
        </div>
      ) : assignments.length === 0 && saved.length === 0 ? (
        <EmptyState
          title={t('assignments.emptyTitle')}
          description={t('assignments.emptyDescription')}
        />
      ) : assignments.length > 0 ? (
        <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {assignments.map((assignment) => (
            <QuizAssignmentCard key={assignment.id} assignment={assignment} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
