import {
  fetchModuleList,
  fetchModulePage,
  type ModuleListItem,
  type ModulePageSize,
} from '@/entities/module';
import { useAuthContext } from '@/features/auth-session';
import { apiErrorMessage } from '@/shared/lib/apiErrorMessage';
import { useI18n } from '@/shared/i18n/useI18n';
import { Button } from '@/shared/ui/button';
import {
  DEFAULT_MODULE_QUERY,
  DashboardModulesSection,
  type DashboardModuleQuery,
} from '@/widgets/dashboard-module-list';
import { useCallback, useEffect, useState } from 'react';

function isModulePageSize(value: number): value is ModulePageSize {
  return value === 16 || value === 32 || value === 64;
}

const DashboardPage = () => {
  const { t } = useI18n();
  const { user } = useAuthContext();
  const isAdmin = user?.role === 'ADMIN';
  const [query, setQuery] =
    useState<DashboardModuleQuery>(DEFAULT_MODULE_QUERY);
  const [reloadKey, setReloadKey] = useState(0);
  const [modules, setModules] = useState<ModuleListItem[]>([]);
  const [allModules, setAllModules] = useState<ModuleListItem[]>([]);
  const [moduleTotal, setModuleTotal] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleQueryChange = useCallback((next: DashboardModuleQuery) => {
    const limit = isModulePageSize(next.limit) ? next.limit : 16;
    setQuery({
      ...next,
      limit,
      page: Math.max(1, next.page),
    });
  }, []);

  useEffect(() => {
    if (isAdmin) {
      setAllModules([]);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const moduleRows = await fetchModuleList();
        if (!cancelled) setAllModules(moduleRows);
      } catch (error) {
        if (!cancelled) setLoadError(apiErrorMessage(error));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAdmin, reloadKey]);

  useEffect(() => {
    if (isAdmin) {
      setModules([]);
      setModuleTotal(0);
      setListLoading(false);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setListLoading(true);
    setLoadError(null);

    void (async () => {
      try {
        const page = await fetchModulePage({
          page: query.page,
          limit: query.limit,
          search: query.search,
          type: query.type === 'ALL' ? undefined : query.type,
          sort: query.sort,
        });
        if (cancelled) return;

        const totalPages = Math.max(1, Math.ceil(page.total / query.limit));
        if (query.page > totalPages) {
          setQuery((current) =>
            current.page === query.page &&
            current.limit === query.limit &&
            current.search === query.search &&
            current.type === query.type &&
            current.sort === query.sort
              ? { ...current, page: totalPages }
              : current,
          );
          return;
        }

        setModules(page.items);
        setModuleTotal(page.total);
      } catch (error) {
        if (!cancelled) setLoadError(apiErrorMessage(error));
      } finally {
        if (!cancelled) setListLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAdmin, query, reloadKey]);

  const handleModuleDeleted = useCallback(() => {
    const leavingEmptyPage = modules.length <= 1 && query.page > 1;
    if (leavingEmptyPage) {
      setQuery((current) => ({ ...current, page: current.page - 1 }));
    }
    setReloadKey((key) => key + 1);
  }, [modules.length, query.page]);

  return (
    <div className="font-(family-name:--font-dm-sans)">
      {loadError && (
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
      )}

      <DashboardModulesSection
        modules={modules}
        total={moduleTotal}
        hasAnyModules={allModules.length > 0}
        loading={listLoading}
        query={query}
        canCreate={!isAdmin}
        onQueryChange={handleQueryChange}
        onModuleDeleted={handleModuleDeleted}
      />
    </div>
  );
};

export default DashboardPage;
