import type { QueryResultSet } from "./types";

export type GradeOutcome = {
  passed: boolean;
  reason: string;
};

function roundNumber(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

export function normalizeValue(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return roundNumber(value);
  if (typeof value === "boolean") return value ? 1 : 0;

  const text = String(value).trim();
  if (text === "") return "";

  const asNumber = Number(text);
  if (text !== "" && Number.isFinite(asNumber)) return roundNumber(asNumber);
  return text;
}

function normalizeRows(result: QueryResultSet) {
  return result.values.map((row) => row.map(normalizeValue));
}

function serialize(row: Array<string | number | null>) {
  return JSON.stringify(row);
}

export function compareResultSets(
  student: QueryResultSet,
  expected: QueryResultSet,
  strictOrder: boolean,
): GradeOutcome {
  if (!student || !expected) {
    return { passed: false, reason: "Missing result set." };
  }

  if (student.columns.length !== expected.columns.length) {
    return {
      passed: false,
      reason: `Expected ${expected.columns.length} column(s) but your query returned ${student.columns.length}.`,
    };
  }

  const studentRows = normalizeRows(student);
  const expectedRows = normalizeRows(expected);

  if (studentRows.length !== expectedRows.length) {
    return {
      passed: false,
      reason: `Expected ${expectedRows.length} row(s) but your query returned ${studentRows.length}.`,
    };
  }

  if (strictOrder) {
    const same = studentRows.every(
      (row, index) => serialize(row) === serialize(expectedRows[index]),
    );
    return same
      ? { passed: true, reason: "" }
      : { passed: false, reason: "Rows are not in the expected order or values differ." };
  }

  const sortedStudent = studentRows.map(serialize).sort();
  const sortedExpected = expectedRows.map(serialize).sort();
  const same =
    sortedStudent.length === sortedExpected.length &&
    sortedStudent.every((row, index) => row === sortedExpected[index]);

  return same
    ? { passed: true, reason: "" }
    : { passed: false, reason: "Returned rows do not match the expected result set." };
}
