import { apiClient } from '@/shared/api/client';
import type {
  CreateModuleResult,
  ModuleCard,
  ModuleDetail,
  ModuleId,
  ModuleListItem,
  ModuleQuestion,
  ModuleSessionActivityPage,
  ModuleType,
  ModulesDashboardSummary,
  QuizQuestionsPage,
  QuizSessionDetail,
  QuestionType,
} from '../model/types';
import {
  normalizeActivityPage,
  normalizeModuleDetail,
  normalizeModuleQuestion,
} from '../lib/normalize';

export { normalizeModuleQuestion } from '../lib/normalize';

export async function fetchModulesDashboardSummary() {
  const { data } =
    await apiClient.get<ModulesDashboardSummary>('/modules/summary');
  return data;
}

export async function fetchRecentModuleActivity(params?: {
  take?: number;
  cursor?: string | null;
}) {
  const { data } = await apiClient.get<ModuleSessionActivityPage>(
    '/modules/activity',
    {
      params: {
        take: params?.take,
        cursor: params?.cursor ?? undefined,
      },
    },
  );
  return normalizeActivityPage(data);
}

export const MODULE_PAGE_SIZES = [16, 32, 64] as const;
export type ModulePageSize = (typeof MODULE_PAGE_SIZES)[number];

export type ModuleListPageQuery = {
  page: number;
  limit: ModulePageSize;
  search?: string;
  type?: ModuleType;
  sort?: 'updated' | 'title';
};

export type ModuleListPage = {
  items: ModuleListItem[];
  total: number;
  page: number;
  limit: ModulePageSize;
};

export async function fetchModuleList() {
  const { data } = await apiClient.get<ModuleListItem[]>('/modules');
  return data;
}

export async function fetchModulePage(query: ModuleListPageQuery) {
  const search = query.search?.trim();
  const { data } = await apiClient.get<ModuleListPage>('/modules', {
    params: {
      page: query.page,
      limit: query.limit,
      search: search ? search : undefined,
      type: query.type,
      sort: query.sort,
    },
  });
  return data;
}

export async function createModule(payload: {
  title: string;
  description?: string | null;
  type: ModuleType;
}): Promise<CreateModuleResult> {
  const { data } = await apiClient.post<CreateModuleResult>(
    '/modules',
    payload,
  );
  return data;
}

export async function fetchModuleById(moduleId: ModuleId) {
  const { data } = await apiClient.get<ModuleDetail>(`/modules/${moduleId}`);
  return normalizeModuleDetail(data);
}

export async function updateModule(
  moduleId: ModuleId,
  body: {
    title?: string;
    description?: string | null;
    type?: ModuleType;
    customScoring?: boolean;
  },
) {
  const { data } = await apiClient.patch<CreateModuleResult>(
    `/modules/${moduleId}`,
    body,
  );
  return data;
}

export async function deleteModule(moduleId: ModuleId) {
  await apiClient.delete(`/modules/${moduleId}`);
}

export async function createCard(
  moduleId: ModuleId,
  body: { question: string; answer: string; orderIndex?: number },
) {
  const { data } = await apiClient.post<ModuleCard>(
    `/modules/${moduleId}/cards`,
    body,
  );
  return data;
}

export async function updateCard(
  moduleId: ModuleId,
  cardId: string,
  body: { question?: string; answer?: string; orderIndex?: number },
) {
  const { data } = await apiClient.patch<ModuleCard>(
    `/modules/${moduleId}/cards/${cardId}`,
    body,
  );
  return data;
}

export async function deleteCard(moduleId: ModuleId, cardId: string) {
  await apiClient.delete(`/modules/${moduleId}/cards/${cardId}`);
}

export async function createFlashcardSession(
  moduleId: ModuleId,
  body: { totalCards: number; knownCount: number; unknownCount: number },
) {
  const { data } = await apiClient.post<{
    id: string;
    moduleId: string;
    userId: string;
    totalCards: number;
    knownCount: number;
    unknownCount: number;
    completedAt: string | null;
  }>(`/modules/${moduleId}/flashcard-sessions`, body);
  return data;
}

export async function fetchQuizQuestionsPage(
  moduleId: ModuleId,
  params?: { take?: number; cursor?: string | null; assignmentId?: string },
) {
  const { data } = await apiClient.get<QuizQuestionsPage>(
    `/modules/${moduleId}/quiz-questions`,
    {
      params: {
        take: params?.take,
        cursor: params?.cursor ?? undefined,
        assignmentId: params?.assignmentId || undefined,
      },
    },
  );
  return {
    ...data,
    items: Array.isArray(data.items)
      ? data.items.map(normalizeModuleQuestion)
      : [],
  };
}

export async function createQuizSession(
  moduleId: ModuleId,
  body: {
    answers: Array<{
      questionId: string;
      choiceOptionId?: string | null;
      choiceOptionIds?: string[] | null;
      textAnswer?: string | null;
      matchingAnswer?: Record<string, string> | null;
      orderingAnswer?: string[] | null;
    }>;
    assignmentId?: string;
    retryOfSessionId?: string;
  },
) {
  const { data } = await apiClient.post<QuizSessionDetail>(
    `/modules/${moduleId}/quiz-sessions`,
    body,
  );
  return data;
}

export async function fetchQuizSession(moduleId: ModuleId, sessionId: string) {
  const { data } = await apiClient.get<QuizSessionDetail>(
    `/modules/${moduleId}/quiz-sessions/${sessionId}`,
  );
  return data;
}

export async function createQuestion(
  moduleId: ModuleId,
  body: {
    questionText: string;
    type: QuestionType;
    allowMultipleAnswers?: boolean;
    orderIndex?: number;
    options?: Array<{ text: string; isCorrect: boolean }>;
    matchingPairs?: Array<{ leftItem: string; rightItem: string }>;
    orderingItems?: Array<{ text: string; correctOrder: number }>;
    fillBlanks?: Array<{ answer: string; acceptedVariants?: string[] }>;
    acceptedVariants?: string[];
    points?: number;
  },
) {
  const { data } = await apiClient.post<ModuleQuestion>(
    `/modules/${moduleId}/questions`,
    body,
  );
  return normalizeModuleQuestion(data);
}

export async function updateQuestion(
  moduleId: ModuleId,
  questionId: string,
  body: {
    questionText?: string;
    type?: QuestionType;
    allowMultipleAnswers?: boolean;
    orderIndex?: number;
    options?: Array<{ text: string; isCorrect: boolean }>;
    matchingPairs?: Array<{ leftItem: string; rightItem: string }>;
    orderingItems?: Array<{ text: string; correctOrder: number }>;
    fillBlanks?: Array<{ answer: string; acceptedVariants?: string[] }>;
    acceptedVariants?: string[];
    points?: number;
  },
) {
  const { data } = await apiClient.patch<ModuleQuestion>(
    `/modules/${moduleId}/questions/${questionId}`,
    body,
  );
  return normalizeModuleQuestion(data);
}

export async function deleteQuestion(moduleId: ModuleId, questionId: string) {
  await apiClient.delete(`/modules/${moduleId}/questions/${questionId}`);
}

function normalizedApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '/api').trim();
  if (!raw) return '/api';
  const withoutTrailing = raw.replace(/\/+$/, '');
  if (/^https?:\/\//i.test(withoutTrailing)) {
    return withoutTrailing;
  }
  return withoutTrailing.startsWith('/')
    ? withoutTrailing
    : `/${withoutTrailing}`;
}

export function questionImageUrl(
  moduleId: ModuleId,
  questionId: string,
  options?: { version?: string | number | null; assignmentId?: string | null },
) {
  const apiBase = normalizedApiBaseUrl();
  const path = `/modules/${encodeURIComponent(moduleId)}/questions/${encodeURIComponent(questionId)}/image`;
  const base = `${apiBase}${path}`;
  const search = new URLSearchParams();
  const version = options?.version;
  if (version !== undefined && version !== null && version !== '') {
    search.set('v', String(version));
  }
  const assignmentId = options?.assignmentId?.trim();
  if (assignmentId) {
    search.set('assignmentId', assignmentId);
  }
  const query = search.toString();
  return query ? `${base}?${query}` : base;
}

export async function uploadQuestionImage(
  moduleId: ModuleId,
  questionId: string,
  file: File,
) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post<ModuleQuestion>(
    `/modules/${moduleId}/questions/${questionId}/image`,
    formData,
    {
      transformRequest: [
        (data, headers) => {
          if (data instanceof FormData) {
            delete headers['Content-Type'];
          }
          return data;
        },
      ],
      timeout: 60_000,
    },
  );
  return normalizeModuleQuestion(data);
}

export async function deleteQuestionImage(
  moduleId: ModuleId,
  questionId: string,
) {
  await apiClient.delete(`/modules/${moduleId}/questions/${questionId}/image`);
}
