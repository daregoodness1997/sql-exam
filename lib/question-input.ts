import { QUESTION_DIFFICULTIES } from "./question-categories";
import { parseChecklistText, type ChecklistItem } from "./sql/checklist";

export type ParsedQuestion = {
  title: string;
  prompt: string;
  category: string;
  difficulty: string;
  points: number;
  referenceSQL: string;
  hint: string | null;
  orderMatters: boolean;
  checklist: ChecklistItem[];
  position: number | null;
};

export function parseQuestionForm(formData: FormData): ParsedQuestion {
  const title = String(formData.get("title") ?? "").trim();
  const prompt = String(formData.get("prompt") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const difficulty = String(formData.get("difficulty") ?? "").trim();
  const referenceSQL = String(formData.get("referenceSQL") ?? "").trim();
  const hint = String(formData.get("hint") ?? "").trim();
  const checklist = parseChecklistText(String(formData.get("checklist") ?? ""));
  const orderMatters = formData.get("orderMatters") === "on";
  const points = Math.max(1, Number(formData.get("points") ?? 10) || 10);
  const rawPosition = Number(formData.get("position"));
  const position = Number.isFinite(rawPosition) && rawPosition >= 0 ? Math.floor(rawPosition) : null;

  if (!title || !prompt || !category || !referenceSQL) {
    throw new Error("Title, prompt, category and reference SQL are required");
  }
  if (!(QUESTION_DIFFICULTIES as readonly string[]).includes(difficulty)) {
    throw new Error("Difficulty must be Beginner, Intermediate or Advanced");
  }

  return {
    title,
    prompt,
    category,
    difficulty,
    points,
    referenceSQL,
    hint: hint || null,
    orderMatters,
    checklist,
    position,
  };
}
