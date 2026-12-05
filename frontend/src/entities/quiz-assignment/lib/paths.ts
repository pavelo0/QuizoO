export function joinPreviewPath(code: string) {
  return `/app/assignments/join/${encodeURIComponent(code)}`;
}

export function quizStudyPath(moduleId: string, assignmentId: string) {
  return `/app/modules/${encodeURIComponent(moduleId)}/quiz-study?assignment=${encodeURIComponent(assignmentId)}`;
}
