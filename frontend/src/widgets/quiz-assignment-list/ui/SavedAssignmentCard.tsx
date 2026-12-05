import {
  joinPreviewPath,
  quizStudyPath,
  timeLeftLabel,
  type SavedQuizAssignment,
} from '@/entities/quiz-assignment';
import { useI18n } from '@/shared/i18n/useI18n';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardFooter } from '@/shared/ui/card';
import { ModuleBadge } from '@/shared/ui/module-badge';
import { cn } from '@/shared/lib/utils';
import { ClipboardList, Clock } from 'lucide-react';
import { memo } from 'react';
import { Link } from 'react-router-dom';

type SavedAssignmentCardProps = {
  item: SavedQuizAssignment;
};

function SavedAssignmentCardInner({ item }: SavedAssignmentCardProps) {
  const { t } = useI18n();
  const kind =
    item.moduleType === 'FLASHCARD'
      ? t('assignments.kindCards')
      : t('assignments.kindQuiz');
  const closedCopy =
    item.closedReason === 'revoked'
      ? t('assignments.codeRevoked')
      : t('assignments.codeExpired');
  const canStart = !item.closed && item.moduleType === 'QUIZ';

  return (
    <div className="h-full">
      <Card
        className={cn(
          'landing-card flex h-full min-h-[290px] flex-col gap-0 rounded-[17px] border border-(--border-default) bg-(--surface-color) py-0 shadow-none ring-0',
        )}
      >
        <CardContent className="flex flex-1 flex-col px-5 pt-5 pb-0">
          <ModuleBadge variant="mint" className="w-fit">
            {kind}
          </ModuleBadge>
          <h3 className="mt-4 line-clamp-3 min-h-[5.25rem] font-(family-name:--font-dm-sans) text-lg font-bold text-(--text-primary)">
            <Link
              to={joinPreviewPath(item.code)}
              className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-accent)"
            >
              {item.moduleTitle}
            </Link>
          </h3>
          <p className="mt-2 text-sm text-(--text-secondary)">
            {t('assignments.owner', { name: item.ownerName })}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-sm text-(--text-secondary)">
            <Clock
              className="size-3.5 shrink-0 opacity-80"
              strokeWidth={2}
              aria-hidden
            />
            <span>
              {item.closed ? closedCopy : timeLeftLabel(item.deadline, t)}
            </span>
          </div>
        </CardContent>
        <CardFooter className="mt-auto flex flex-col border-0 px-5 pt-5 pb-5">
          {canStart ? (
            <Button
              variant="quiz"
              size="cta"
              className="mt-auto w-full"
              asChild
            >
              <Link to={quizStudyPath(item.moduleId, item.id)}>
                <ClipboardList className="size-4" strokeWidth={2} aria-hidden />
                {t('assignments.start')}
              </Link>
            </Button>
          ) : null}
        </CardFooter>
      </Card>
    </div>
  );
}

export const SavedAssignmentCard = memo(SavedAssignmentCardInner);
SavedAssignmentCard.displayName = 'SavedAssignmentCard';
