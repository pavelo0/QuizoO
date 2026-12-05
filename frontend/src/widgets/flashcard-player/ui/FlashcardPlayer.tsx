import { BackLink } from '@/shared/ui/back-link';
import { useFlashcardStudy } from '../model/useFlashcardStudy';
import { FlashcardResultView } from './FlashcardResultView';
import { FlashcardStudyView } from './FlashcardStudyView';

export function FlashcardPlayer() {
  const study = useFlashcardStudy();
  const { t, loadState, moduleId, cards, allAnswered, currentCard } = study;

  if (loadState === 'loading') {
    return (
      <div
        className="flex min-h-[50vh] items-center justify-center text-sm text-(--text-secondary)"
        role="status"
        aria-live="polite"
        aria-busy
      >
        {t('flashStudy.loading')}
      </div>
    );
  }

  if (loadState === 'notfound' || loadState === 'wrongType') {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="text-(--text-secondary)">
          {loadState === 'wrongType'
            ? t('edit.common.wrongTypeFlash')
            : t('edit.common.moduleNotFound')}
        </p>
        <BackLink to="/app" className="mt-6">
          {t('common.backToDashboard')}
        </BackLink>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="text-(--text-secondary)">
          {t('flashStudy.noCardsToStart')}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <BackLink to={`/app/modules/${encodeURIComponent(moduleId)}/edit`}>
            {t('common.backToModule')}
          </BackLink>
        </div>
      </div>
    );
  }

  if (allAnswered) {
    return <FlashcardResultView study={study} />;
  }

  if (!currentCard) return null;

  return <FlashcardStudyView study={study} />;
}
