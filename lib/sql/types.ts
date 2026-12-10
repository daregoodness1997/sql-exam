import type { ChecklistItem } from "./checklist";

export type StudioQuestion = {
  id: string;
  title: string;
  prompt: string;
  category: string;
  difficulty: string;
  points: number;
  referenceSQL: string;
  hint: string | null;
  orderMatters: boolean;
  checklist: ChecklistItem[];
  position: number;
};

export type StudioExam = {
  id: string;
  title: string;
  course: string;
  code: string;
  durationMinutes: number;
  passPercentage: number;
  status: string;
  questions: StudioQuestion[];
};

export type QueryResultSet = {
  columns: string[];
  values: unknown[][];
};

export type QueryExecution =
  | { ok: true; results: QueryResultSet[]; elapsed: number }
  | { ok: false; error: string; elapsed: number };

export type QuestionStatus = {
  passed: boolean;
  earned: number;
  attempts: number;
  submittedSQL: string;
};

export type StudioAnswer = {
  questionId: string;
  sql: string;
};

export type EvaluationResult = {
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  submissionId?: string;
};
