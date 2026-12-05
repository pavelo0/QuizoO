import { DashboardModuleCard } from './DashboardModuleCard';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Input } from '@/shared/ui/input';
import { nativeSelectClassName } from '@/shared/ui/native-select';
import { PageHead } from '@/shared/ui/page-head';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useI18n } from '@/shared/i18n/useI18n';
import { MAX_MODULE_TITLE_LENGTH } from '@/shared/config/module';
import { cn } from '@/shared/lib/utils';
import {
  MODULE_PAGE_SIZES,
  type ModuleListItem,
  type ModulePageSize,
  type ModuleType,
} from '@/entities/module';
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react';
import { memo } from 'react';
import { useNavigate } from 'react-router-dom';

export type DashboardModuleQuery = {
  page: number;
  limit: ModulePageSize;
  search: string;
  type: 'ALL' | ModuleType;
  sort: 'updated' | 'title';
};

export const DEFAULT_MODULE_QUERY: DashboardModuleQuery = {
  page: 1,
  limit: 16,
  search: '',
  type: 'ALL',
  sort: 'updated',
};

export type DashboardModulesSectionProps = {
  modules: ModuleListItem[];
  total: number;
  hasAnyModules: boolean;
  loading: boolean;
  query: DashboardModuleQuery;
  canCreate?: boolean;
  onQueryChange: (query: DashboardModuleQuery) => void;
  onModuleDeleted: (moduleId: string) => Promise<void> | void;
};

function visiblePages(
  current: number,
  totalPages: number,
): Array<number | 'gap'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  const items: Array<number | 'gap'> = [1];
  if (start > 2) items.push('gap');
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < totalPages - 1) items.push('gap');
  items.push(totalPages);
  return items;
}

const NewModuleButton = memo(function NewModuleButton() {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <Button
      type="button"
      variant="cta"
      size="outlineCompact"
      className="h-11 shrink-0 rounded-xl px-5"
      onClick={() => navigate('/app/modules/create')}
    >
      <Plus className="size-4" strokeWidth={2.5} aria-hidden />
      {t('modules.newModule')}
    </Button>
  );
});
NewModuleButton.displayName = 'NewModuleButton';

function DashboardModulesSectionInner({
  modules,
  total,
  hasAnyModules,
  loading,
  query,
  canCreate = true,
  onQueryChange,
  onModuleDeleted,
}: DashboardModulesSectionProps) {
  const { t } = useI18n();
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const currentPage = Math.min(query.page, totalPages);
  const rangeFrom = total === 0 ? 0 : (currentPage - 1) * query.limit + 1;
  const rangeTo = Math.min(currentPage * query.limit, total);

  const filters: Array<{ id: DashboardModuleQuery['type']; label: string }> = [
    { id: 'ALL', label: t('modules.filterAll') },
    { id: 'FLASHCARD', label: t('modules.filterCards') },
    { id: 'QUIZ', label: t('modules.filterQuizzes') },
  ];

  const changeQuery = (
    partial: Partial<DashboardModuleQuery>,
    resetPage: boolean,
  ) => {
    onQueryChange({
      ...query,
      ...partial,
      page: resetPage ? 1 : (partial.page ?? query.page),
    });
  };

  return (
    <section aria-labelledby="modules-heading">
      <PageHead
        id="modules-heading"
        title={t('modules.myModules')}
        hint={t('modules.headingHint')}
        hintLabel={t('modules.headingHintLabel')}
        action={canCreate ? <NewModuleButton /> : undefined}
        className="mb-6"
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="dashboard-module-search" className="sr-only">
            {t('modules.searchModules')}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-4 z-10 size-4 -translate-y-1/2 text-(--text-secondary)"
            strokeWidth={2}
            aria-hidden
          />
          <Input
            id="dashboard-module-search"
            type="text"
            role="searchbox"
            value={query.search}
            onChange={(ev) =>
              changeQuery(
                {
                  search: ev.target.value.slice(0, MAX_MODULE_TITLE_LENGTH),
                },
                true,
              )
            }
            placeholder={t('modules.searchPlaceholder')}
            maxLength={MAX_MODULE_TITLE_LENGTH}
            autoComplete="off"
            className={cn(
              'h-12 rounded-xl border-(--border-default) bg-(--surface-color) py-0 pl-11 text-sm',
              query.search.length > 0 ? 'pr-12' : 'pr-4',
            )}
          />
          {query.search.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-2 z-10 size-8 -translate-y-1/2 rounded-full text-(--text-secondary)"
              onClick={() => changeQuery({ search: '' }, true)}
              aria-label={t('aria.clearSearch')}
            >
              <X className="size-4" strokeWidth={2} />
            </Button>
          )}
        </div>
        <label className="sr-only" htmlFor="module-sort">
          {t('modules.sortUpdated')}
        </label>
        <select
          id="module-sort"
          value={query.sort}
          onChange={(event) =>
            changeQuery(
              { sort: event.target.value as DashboardModuleQuery['sort'] },
              true,
            )
          }
          className={nativeSelectClassName}
        >
          <option value="updated">{t('modules.sortUpdated')}</option>
          <option value="title">{t('modules.sortTitle')}</option>
        </select>
      </div>

      <Tabs
        value={query.type}
        onValueChange={(value) =>
          changeQuery({ type: value as DashboardModuleQuery['type'] }, true)
        }
        className="mb-4"
      >
        <TabsList aria-label={t('modules.filterAll')}>
          {filters.map((filter) => (
            <TabsTrigger key={filter.id} value={filter.id}>
              {filter.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {modules.length > 0 && (
        <nav
          aria-label={t('modules.pagination')}
          className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-(--text-secondary)">
            {t('modules.range', {
              from: rangeFrom,
              to: rangeTo,
              total,
            })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="module-page-size"
              className="text-sm text-(--text-secondary)"
            >
              {t('modules.pageSize')}
            </label>
            <select
              id="module-page-size"
              value={query.limit}
              onChange={(event) => {
                const limit = Number(event.target.value);
                if (!MODULE_PAGE_SIZES.includes(limit as ModulePageSize)) {
                  return;
                }
                changeQuery({ limit: limit as ModulePageSize }, true);
              }}
              className={nativeSelectClassName}
            >
              {MODULE_PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="outlineSoft"
              className="h-12 min-w-12 rounded-xl px-3"
              disabled={currentPage <= 1}
              aria-label={t('modules.prevPage')}
              onClick={() => changeQuery({ page: currentPage - 1 }, false)}
            >
              <ChevronLeft className="size-4" strokeWidth={2} aria-hidden />
            </Button>
            {visiblePages(currentPage, totalPages).map((item, index) =>
              item === 'gap' ? (
                <span
                  key={`gap-${index}`}
                  className="px-1 text-sm text-(--text-secondary)"
                  aria-hidden
                >
                  …
                </span>
              ) : (
                <Button
                  key={item}
                  type="button"
                  variant={item === currentPage ? 'cta' : 'outlineSoft'}
                  className="h-12 min-w-12 rounded-xl px-3"
                  aria-label={t('modules.pageNumber', { page: item })}
                  aria-current={item === currentPage ? 'page' : undefined}
                  onClick={() => changeQuery({ page: item }, false)}
                >
                  {item}
                </Button>
              ),
            )}
            <Button
              type="button"
              variant="outlineSoft"
              className="h-12 min-w-12 rounded-xl px-3"
              disabled={currentPage >= totalPages}
              aria-label={t('modules.nextPage')}
              onClick={() => changeQuery({ page: currentPage + 1 }, false)}
            >
              <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
            </Button>
          </div>
        </nav>
      )}

      {loading && modules.length === 0 ? (
        <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((key) => (
            <div
              key={key}
              className="h-72 animate-pulse rounded-2xl bg-(--border-default)/50"
            />
          ))}
        </div>
      ) : modules.length === 0 ? (
        <EmptyState
          showMascot={!hasAnyModules}
          title={
            hasAnyModules
              ? t('modules.noModulesMatch')
              : t('modules.emptyLibrary')
          }
          description={
            hasAnyModules
              ? t('modules.noModulesMatch')
              : canCreate
                ? t('modules.noModulesYet')
                : undefined
          }
        />
      ) : (
        <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => (
            <DashboardModuleCard
              key={module.id}
              module={module}
              onModuleDeleted={onModuleDeleted}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export const DashboardModulesSection = memo(DashboardModulesSectionInner);
DashboardModulesSection.displayName = 'DashboardModulesSection';
