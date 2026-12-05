export type QuizAssignmentId = string;

export type QuizAssignmentSummary = {
  id: QuizAssignmentId;
  code: string;
  moduleId: string;
  moduleTitle: string;
  deadline: string;
  createdAt: string;
  attemptCount: number;
  closed: boolean;
  closedReason?: AssignmentClosedReason;
};

export type QuizAssignmentAttempt = {
  id: string;
  userId: string;
  username: string | null;
  email: string;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  pointsEarned: number | null;
  pointsMax: number | null;
  completedAt: string | null;
};

export type QuizAssignmentDetail = QuizAssignmentSummary & {
  attempts: QuizAssignmentAttempt[];
};

export type AssignmentClosedReason = 'deadline' | 'revoked' | null;

export type QuizModuleKind = 'QUIZ' | 'FLASHCARD';

export type QuizAssignmentJoin = {
  id: QuizAssignmentId;
  code: string;
  moduleId: string;
  moduleTitle: string;
  moduleType: QuizModuleKind;
  ownerName: string;
  deadline: string;
  questionCount: number;
  itemCount: number;
  closed: boolean;
  closedReason: AssignmentClosedReason;
  saved: boolean;
};

export type ModuleAccessState = {
  supported: boolean;
  assignment: QuizAssignmentSummary | null;
};

export type SavedQuizAssignment = {
  id: QuizAssignmentId;
  code: string;
  moduleId: string;
  moduleTitle: string;
  moduleType: QuizModuleKind;
  ownerName: string;
  deadline: string;
  questionCount: number;
  itemCount: number;
  closed: boolean;
  closedReason: AssignmentClosedReason;
  savedAt: string;
};
