import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { Card, CardContent, CardFooter } from '@/shared/ui/card';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog';
import { deleteModuleById } from '@/features/delete-module';
import { useI18n } from '@/shared/i18n/useI18n';
import { cn } from '@/shared/lib/utils';
import type { ModuleListItem } from '@/entities/module';
import { ClipboardList, Clock, Layers, Trash2 } from 'lucide-react';
import { ModuleBadge } from '@/shared/ui/module-badge';
import { memo, useCallback, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

function formatLastStudied(
  iso: string | null,
  locale: 'en' | 'ru',
  t: (key: string) => string,
): string {
  if (!iso) return t('modules.notStudiedYet');
  const diffSec = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(diffSec);
  if (abs < 45) return t('modules.justNow');
  if (abs < 3600) return rtf.format(Math.floor(diffSec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.floor(diffSec / 3600), 'hour');
  if (abs < 604800) return rtf.format(Math.floor(diffSec / 86400), 'day');
  return rtf.format(Math.floor(diffSec / 604800), 'week');
}

export type DashboardModuleCardProps = {
  module: ModuleListItem;
  onModuleDeleted: (moduleId: string) => Promise<void> | void;
};

function DashboardModuleCardInner({
  module,
  onModuleDeleted,
}: DashboardModuleCardProps) {
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const studySets = module.studySets ?? [];
  const [primarySet, ...otherSets] = studySets;
  const isFlash = module.type === 'FLASHCARD';
  const count = isFlash ? module.cardCount : module.questionCount;
  const canStart = count > 0;
  const titleId = `module-title-${module.id}`;
  const settingsHref = isFlash
    ? `/app/modules/${encodeURIComponent(module.id)}/edit`
    : `/app/modules/${encodeURIComponent(module.id)}/quiz-edit`;
  const studyHref = isFlash
    ? `/app/modules/${encodeURIComponent(module.id)}/flash-study`
    : `/app/modules/${encodeURIComponent(module.id)}/quiz-study`;

  const openSettings = useCallback(() => {
    void navigate(settingsHref);
  }, [navigate, settingsHref]);

  const openStudy = useCallback(() => {
    void navigate(studyHref);
  }, [navigate, studyHref]);

  const openSet = useCallback(
    (setId: string) => {
      void navigate(`/app/sets/${encodeURIComponent(setId)}`);
    },
    [navigate],
  );

  const handleDelete = useCallback(async () => {
    setDeletePending(true);
    try {
      await deleteModuleById(module.id);
      await onModuleDeleted(module.id);
      setDeleteOpen(false);
      toast.success(t('modules.moduleDeleted'));
    } catch {
      toast.error(t('modules.moduleDeleteFailed'));
    } finally {
      setDeletePending(false);
    }
  }, [module.id, onModuleDeleted, t]);

  return (
    <div className="h-full">
      <Card
        role="link"
        tabIndex={0}
        aria-labelledby={titleId}
        onClick={openSettings}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openSettings();
          }
        }}
        className={cn(
          'landing-card flex h-full min-h-[290px] flex-col gap-0 rounded-[17px] border border-(--border-default) bg-(--surface-color) py-0 shadow-none ring-0',
          'cursor-pointer',
          'focus-visible:border-(--primary-accent) focus-visible:ring-2 focus-visible:ring-(--primary-accent)/25 focus-visible:outline-none',
        )}
      >
        <CardContent className="flex flex-1 flex-col px-5 pt-5 pb-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-hidden">
              <ModuleBadge variant="mint" className="shrink-0">
                {isFlash
                  ? t('modules.moduleTypeFlashcards')
                  : t('modules.moduleTypeQuiz')}
              </ModuleBadge>
              <ModuleBadge variant="violet" className="shrink-0">
                {isFlash
                  ? t('modules.cards', { count })
                  : t('modules.questions', { count })}
              </ModuleBadge>
              {primarySet ? (
                <button
                  type="button"
                  className="set-chip-target inline-flex max-w-[11rem] min-w-0 shrink rounded-full border-0 bg-transparent p-0 focus-visible:outline-none"
                  title={primarySet.title}
                  aria-label={t('modules.openSet', { title: primarySet.title })}
                  onKeyDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    openSet(primarySet.id);
                  }}
                >
                  <ModuleBadge
                    variant="amber"
                    className="set-chip max-w-full min-w-0"
                  >
                    <span className="truncate">{primarySet.title}</span>
                  </ModuleBadge>
                </button>
              ) : null}
              {otherSets.length > 0 ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="set-chip-target inline-flex shrink-0 rounded-full border-0 bg-transparent p-0 focus-visible:outline-none"
                      aria-label={t('modules.moreSetsLabel', {
                        count: otherSets.length,
                      })}
                      onKeyDown={(event) => event.stopPropagation()}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <ModuleBadge variant="amber" className="set-chip">
                        {t('modules.moreSets', { count: otherSets.length })}
                      </ModuleBadge>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {otherSets.map((set) => (
                      <DropdownMenuItem
                        key={set.id}
                        onSelect={() => openSet(set.id)}
                      >
                        {set.title}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
            <Button
              type="button"
              variant="outlineSoft"
              size="icon-sm"
              className="size-8 rounded-lg text-(--text-secondary)"
              aria-label={t('aria.deleteModule')}
              title={t('aria.deleteModule')}
              onKeyDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setDeleteOpen(true);
              }}
            >
              <Trash2 className="size-4" strokeWidth={2} />
            </Button>
          </div>
          <h3
            id={titleId}
            className="mt-4 line-clamp-3 min-h-[5.25rem] font-(family-name:--font-dm-sans) text-lg font-bold text-(--text-primary)"
          >
            {module.title}
          </h3>
          <p className="mt-2 line-clamp-3 min-h-[calc(0.875rem*1.625*3)] text-sm leading-relaxed text-(--text-secondary)">
            {module.description?.trim() || t('modules.noDescription')}
          </p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-(--text-secondary)">
            <Clock
              className="size-3.5 shrink-0 opacity-80"
              strokeWidth={2}
              aria-hidden
            />
            <span>
              {t('modules.lastStudied', {
                value: formatLastStudied(module.lastStudiedAt, locale, t),
              })}
            </span>
          </div>
        </CardContent>
        <CardFooter className="mt-auto flex flex-col border-0 px-5 pt-5 pb-5">
          <Button
            type="button"
            disabled={!canStart}
            onClick={(e) => {
              e.stopPropagation();
              openStudy();
            }}
            title={
              !canStart
                ? isFlash
                  ? t('modules.addFlashcardsToStart')
                  : t('modules.addQuestionsToStart')
                : undefined
            }
            variant={isFlash ? 'cta' : 'quiz'}
            size="cta"
            className="mt-auto w-full"
          >
            {isFlash ? (
              <>
                <Layers className="size-4" strokeWidth={2} aria-hidden />
                {t('modules.studyFlashcards')}
              </>
            ) : (
              <>
                <ClipboardList className="size-4" strokeWidth={2} aria-hidden />
                {t('modules.startQuiz')}
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="max-w-sm border-(--border-default) bg-(--bg-color) text-(--text-primary)">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-(family-name:--font-syne) text-base">
              {t('modules.deleteTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription className="font-(family-name:--font-dm-sans) text-(--text-secondary)">
              {t('modules.deleteDescription', {
                title: module.title,
                items: isFlash
                  ? t('modules.cards', { count })
                  : t('modules.questions', { count }),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:flex-col sm:gap-2">
            <AlertDialogCancel
              className="w-full border-(--border-default) sm:w-full"
              disabled={deletePending}
            >
              {t('common.cancel')}
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              className="w-full sm:w-full"
              disabled={deletePending}
              onClick={() => void handleDelete()}
            >
              {deletePending
                ? t('common.deleting')
                : t('edit.common.deleteAction')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export const DashboardModuleCard = memo(DashboardModuleCardInner);
DashboardModuleCard.displayName = 'DashboardModuleCard';
