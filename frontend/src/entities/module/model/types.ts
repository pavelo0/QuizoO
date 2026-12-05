/**
 * Модуль обучения (API `/modules`).
 */

export type ModuleId = string;

export type ModuleType = 'FLASHCARD' | 'QUIZ';
export type QuestionType =
  | 'CHOICE'
  | 'TEXT'
  | 'MATCHING'
  | 'ORDERING'
  | 'FILL_BLANK';

/** Карточка модуля (флешкарточки) */
export interface ModuleCard {
  id: string;
  moduleId: string;
  question: string;
  answer: string;
  orderIndex: number;
  createdAt: string;
}

export interface ModuleQuestionOption {
  id: string;
  questionId: string;
  text: string;
  isCorrect: boolean;
}

export interface ModuleMatchingPair {
  id: string;
  questionId: string;
  leftItem: string;
  rightItem: string;
}

export interface ModuleOrderingItem {
  id: string;
  questionId?: string;
  text: string;
  correctOrder?: number;
}

export interface ModuleFillBlank {
  id: string;
  questionId?: string;
  blankIndex: number;
  answer: string;
  acceptedVariants?: string[];
}

export interface ModuleQuestion {
  id: string;
  moduleId: string;
  questionText: string;
  type: QuestionType;
  allowMultipleAnswers: boolean;
  questionImageMime: string | null;
  orderIndex: number;
  points: number;
  createdAt: string;
  questionOptions: ModuleQuestionOption[];
  matchingPairs: ModuleMatchingPair[];
  orderingItems: ModuleOrderingItem[];
  fillBlanks: ModuleFillBlank[];
  acceptedVariants?: string[];
}

/** Детали модуля из `GET /modules/:id` */
export interface ModuleDetail {
  id: ModuleId;
  userId: string;
  title: string;
  description: string | null;
  type: ModuleType;
  customScoring: boolean;
  createdAt: string;
  updatedAt: string;
  cardCount: number;
  questionCount: number;
  cards: ModuleCard[];
  questions: ModuleQuestion[];
}

export interface CreateModuleResult {
  id: ModuleId;
  title: string;
  description: string | null;
  type: ModuleType;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

/** Тематический набор, в который входит модуль. */
export interface ModuleStudySetRef {
  id: string;
  title: string;
}

/** Элемент списка из `GET /modules` */
export interface ModuleListItem {
  id: ModuleId;
  title: string;
  description: string | null;
  type: ModuleType;
  createdAt: string;
  updatedAt: string;
  cardCount: number;
  questionCount: number;
  lastStudiedAt: string | null;
  studySets: ModuleStudySetRef[];
}

/** Ответ `GET /modules/summary` */
export interface ModulesDashboardSummary {
  totalModules: number;
  activeModules: number;
  cardsStudied: number;
  averageQuizScore: number | null;
}

type SessionActivityBase = {
  id: string;
  moduleId: string;
  moduleTitle: string;
  moduleType: ModuleType;
  at: string;
};

export type FlashcardSessionActivity = SessionActivityBase & {
  kind: 'FLASHCARD_SESSION';
  knownCount: number;
  unknownCount: number;
  totalCards: number;
};

export type QuizSessionActivity = SessionActivityBase & {
  kind: 'QUIZ_SESSION';
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
};

export type ModuleSessionActivity =
  | FlashcardSessionActivity
  | QuizSessionActivity;

export interface ModuleSessionActivityPage {
  items: ModuleSessionActivity[];
  nextCursor: string | null;
}

export type QuizChoiceUserAnswer = {
  choiceOptionId?: string;
  choiceOptionIds?: string[];
};
export type QuizTextUserAnswer = { textAnswer: string };
export type QuizMatchingUserAnswer = { matchingAnswer: Record<string, string> };
export type QuizOrderingUserAnswer = { orderingAnswer: string[] };
export type QuizFillBlankUserAnswer = {
  fillBlankAnswers: string[];
  blankCorrect?: boolean[];
};

export type QuizUserAnswer =
  | QuizChoiceUserAnswer
  | QuizTextUserAnswer
  | QuizMatchingUserAnswer
  | QuizOrderingUserAnswer
  | QuizFillBlankUserAnswer;

export interface QuizSessionAnswerDetail {
  id: string;
  questionId: string;
  isCorrect: boolean;
  userAnswer: QuizUserAnswer | null;
  question: ModuleQuestion;
}

export interface QuizSessionDetail {
  id: string;
  userId: string;
  moduleId: string;
  moduleTitle: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  pointsEarned: number | null;
  pointsMax: number | null;
  completedAt: string | null;
  answers: QuizSessionAnswerDetail[];
}

export interface QuizQuestionsPage {
  moduleId: string;
  moduleTitle: string;
  total: number;
  items: ModuleQuestion[];
  nextCursor: string | null;
}
