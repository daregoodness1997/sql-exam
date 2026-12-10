import path from "node:path";
import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";
import { SEED_SQL } from "./schema";
import { evaluateChecklist, type ChecklistItem } from "./checklist";
import { compareResultSets } from "./grade";
import type { QueryResultSet, StudioAnswer } from "./types";

export type GradeableQuestion = {
  id: string;
  points: number;
  referenceSQL: string;
  orderMatters: boolean;
  checklist: ChecklistItem[];
};

export type GradeableExam = {
  passPercentage: number;
  questions: GradeableQuestion[];
};

let sqlPromise: Promise<SqlJsStatic> | null = null;

function getSqlJs() {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: (file) => path.join(process.cwd(), "node_modules", "sql.js", "dist", file),
    });
  }
  return sqlPromise;
}

type RunOutcome =
  | { ok: true; results: QueryResultSet[] }
  | { ok: false; error: string };

function runReadOnly(SQL: SqlJsStatic, base: Database, sql: string): RunOutcome {
  const temp = new SQL.Database(base.export());
  try {
    return { ok: true, results: temp.exec(sql) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    temp.close();
  }
}

export async function gradeExam(exam: GradeableExam, answers: StudioAnswer[]) {
  const SQL = await getSqlJs();
  const db = new SQL.Database();

  try {
    db.run(SEED_SQL);
    const answerMap = new Map(answers.map((answer) => [answer.questionId, answer.sql]));

    let score = 0;
    let total = 0;

    for (const question of exam.questions) {
      total += question.points;
      const studentSQL = (answerMap.get(question.id) ?? "").trim();
      if (!studentSQL) continue;

      const student = runReadOnly(SQL, db, studentSQL);
      const reference = runReadOnly(SQL, db, question.referenceSQL);
      if (!student.ok || !reference.ok) continue;
      if (student.results.length === 0 || reference.results.length === 0) continue;

      const comparison = compareResultSets(
        student.results[student.results.length - 1],
        reference.results[reference.results.length - 1],
        question.orderMatters,
      );
      const checklistMet = evaluateChecklist(question.checklist, studentSQL).every((item) => item.met);
      if (comparison.passed && checklistMet) score += question.points;
    }

    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    return {
      score,
      total,
      percentage,
      passed: percentage >= exam.passPercentage,
    };
  } finally {
    db.close();
  }
}
