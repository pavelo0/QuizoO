import type { QuizAssignmentSummary } from '@/entities/quiz-assignment';
import { useI18n } from '@/shared/i18n/useI18n';
import { Card, CardContent } from '@/shared/ui/card';
import { ModuleBadge } from '@/shared/ui/module-badge';
import { cn } from '@/shared/lib/utils';
import { Clock } from 'lucide-react';
import { memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

type QuizAssignmentCardProps = {
  assignment: QuizAssignmentSummary;
};

function QuizAssignmentCardInner({ assignment }: QuizAssignmentCardProps) {
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const titleId = `assignment-title-${assignment.id}`;
  const href = `/app/assignments/${encodeURIComponent(assignment.id)}`;
  const deadline = new Date(assignment.deadline).toLocaleString(locale);
  const status = assignment.closed
    ? assignment.closedReason === 'revoked'
      ? t('assignments.codeRevoked')
      : t('assignments.closed')
    : t('assignments.deadlineUntil', { deadline });

  const open = useCallback(() => {
    void navigate(href);
  }, [href, navigate]);

  return (
    <div className="h-full">
      <Card
        role="link"
        tabIndex={0}
        aria-labelledby={titleId}
        onClick={open}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            open();
          }
        }}
        className={cn(
          'landing-card flex h-full min-h-[290px] flex-col gap-0 rounded-[17px] border border-(--border-default) bg-(--surface-color) py-0 shadow-none ring-0',
          'cursor-pointer',
          'focus-visible:border-(--primary-accent) focus-visible:ring-2 focus-visible:ring-(--primary-accent)/25 focus-visible:outline-none',
        )}
      >
        <CardContent className="flex flex-1 flex-col px-5 pt-5 pb-5">
          <div className="flex min-w-0 flex-nowrap items-center gap-2 overflow-hidden">
            <ModuleBadge variant="mint" className="shrink-0">
              {t('assignments.kindQuiz')}
            </ModuleBadge>
            <ModuleBadge
              variant="violet"
              className="shrink-0 tracking-[0.12em]"
            >
              {assignment.code}
            </ModuleBadge>
          </div>
          <h3
            id={titleId}
            className="mt-4 line-clamp-3 min-h-[5.25rem] font-(family-name:--font-dm-sans) text-lg font-bold text-(--text-primary)"
          >
            {assignment.moduleTitle}
          </h3>
          <div className="mt-4 flex items-center gap-1.5 text-sm text-(--text-secondary)">
            <Clock
              className="size-3.5 shrink-0 opacity-80"
              strokeWidth={2}
              aria-hidden
            />
            <span>{status}</span>
          </div>
          <p className="mt-2 text-sm text-(--text-secondary)">
            {t('assignments.attemptCount', { count: assignment.attemptCount })}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export const QuizAssignmentCard = memo(QuizAssignmentCardInner);
QuizAssignmentCard.displayName = 'QuizAssignmentCard';
