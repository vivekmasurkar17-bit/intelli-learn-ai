export type LearningPath = {
  id: string;
  title: string;
  detail: string;
  duration: string;
  skills: string[];
  lessonId: string;
};

const joinedPathsKey = "intellilearn-joined-learning-paths";
const selectedLessonKey = "intellilearn-selected-lesson";

export const learningPathDefinitions: LearningPath[] = [
  { id: "production-apis", title: "Ship production-ready APIs", detail: "Build and test a typed REST API with authentication and validation.", duration: "3 weeks", skills: ["APIs", "Testing"], lessonId: "complexity" },
  { id: "system-design", title: "System design essentials", detail: "Practice the architecture decisions behind reliable web products.", duration: "2 weeks", skills: ["System design", "SQL"], lessonId: "capstone" },
  { id: "statistics-decisions", title: "Statistics for real decisions", detail: "Turn distributions, experiments, and uncertainty into clear conclusions.", duration: "2 weeks", skills: ["Statistics", "Experimentation"], lessonId: "hash-maps" },
  { id: "modeling-storytelling", title: "Modeling to storytelling", detail: "Train a model, evaluate it honestly, and explain the result to a team.", duration: "4 weeks", skills: ["ML models", "Storytelling"], lessonId: "capstone" },
];

export function getLearningPath(pathId: string) {
  return learningPathDefinitions.find((path) => path.id === pathId) ?? learningPathDefinitions.find((path) => path.title === pathId);
}

export function getJoinedLearningPaths(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(joinedPathsKey) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function joinLearningPath(pathId: string) {
  const next = [...new Set([...getJoinedLearningPaths(), pathId])];
  window.localStorage.setItem(joinedPathsKey, JSON.stringify(next));
  return next;
}

export function saveSelectedLesson(lessonId: string) {
  window.localStorage.setItem(selectedLessonKey, lessonId);
}

export function getSelectedLesson() {
  if (typeof window === "undefined") return "complexity";
  return window.localStorage.getItem(selectedLessonKey) ?? "complexity";
}
