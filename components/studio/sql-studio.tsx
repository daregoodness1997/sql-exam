"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock, Play } from "lucide-react";
import type { Database, SqlJsStatic } from "sql.js";
import { evaluateChecklist, type ChecklistResult } from "@/lib/sql/checklist";
import { compareResultSets } from "@/lib/sql/grade";
import { SEED_SQL } from "@/lib/sql/schema";
import type {
  EvaluationResult,
  QueryExecution,
  QuestionStatus,
  StudioExam,
  StudioQuestion,
} from "@/lib/sql/types";
import { ResultsTable } from "./results-table";
import { SchemaExplorer } from "./schema-explorer";

type EngineState = "loading" | "ready" | "error";

type Banner = { passed: boolean; title: string; detail: string };

function storageKey(examId: string) {
  return `sqlforge:studio:${examId}`;
}

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function SqlStudio({
  exams,
  initialExamId,
}: {
  exams: StudioExam[];
  initialExamId?: string;
}) {
  const sqlRef = useRef<SqlJsStatic | null>(null);
  const dbRef = useRef<Database | null>(null);
  const finishedRef = useRef(false);
  const autoStartedRef = useRef(false);

  const [engineState, setEngineState] = useState<EngineState>("loading");
  const [engineError, setEngineError] = useState("");
  const [database, setDatabase] = useState<Database | null>(null);

  const [activeExam, setActiveExam] = useState<StudioExam | null>(null);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, QuestionStatus>>({});
  const [execution, setExecution] = useState<QueryExecution | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [checklistResults, setChecklistResults] = useState<{
    questionId: string;
    items: ChecklistResult[];
  } | null>(null);

  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("ALL");

  const [endAt, setEndAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);

  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [examFinished, setExamFinished] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const initSqlJs = (await import("sql.js")).default;
        const SQL = await initSqlJs({ locateFile: (file) => `/${file}` });
        if (cancelled) return;

        sqlRef.current = SQL;
        const db = new SQL.Database();
        db.run(SEED_SQL);
        dbRef.current = db;
        setDatabase(db);
        setEngineState("ready");
      } catch (error) {
        if (cancelled) return;
        setEngineError(error instanceof Error ? error.message : String(error));
        setEngineState("error");
      }
    })();

    return () => {
      cancelled = true;
      try {
        dbRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  const execute = useCallback((sqlText: string): QueryExecution => {
    const SQL = sqlRef.current;
    const db = dbRef.current;
    const startedAt = performance.now();

    if (!SQL || !db) {
      return { ok: false, error: "Database is still initialising.", elapsed: 0 };
    }

    let temp: Database | null = null;
    try {
      temp = new SQL.Database(db.export());
      const results = temp.exec(sqlText);
      return { ok: true, results, elapsed: performance.now() - startedAt };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
        elapsed: performance.now() - startedAt,
      };
    } finally {
      try {
        temp?.close();
      } catch {
        // ignore
      }
    }
  }, []);

  const startExam = useCallback((exam: StudioExam) => {
    setActiveExam(exam);
    setIndex(0);
    setExecution(null);
    setBanner(null);
    setResult(null);
    setSubmitError("");
    setExamFinished(false);
    setSearch("");
    setDifficulty("ALL");
    finishedRef.current = false;

    if (exam.durationMinutes > 0) {
      const until = Date.now() + exam.durationMinutes * 60_000;
      setEndAt(until);
      setRemaining(exam.durationMinutes * 60);
    } else {
      setEndAt(null);
      setRemaining(0);
    }

    try {
      const saved = window.localStorage.getItem(storageKey(exam.id));
      if (saved) {
        const parsed = JSON.parse(saved) as {
          drafts?: Record<string, string>;
          statuses?: Record<string, QuestionStatus>;
        };
        setDrafts(parsed.drafts ?? {});
        setStatuses(parsed.statuses ?? {});
      } else {
        setDrafts({});
        setStatuses({});
      }
    } catch {
      setDrafts({});
      setStatuses({});
    }
  }, []);

  const backToLobby = useCallback(() => {
    setActiveExam(null);
    setEndAt(null);
    setRemaining(0);
    setExecution(null);
    setBanner(null);
    setShowConfirm(false);
    setSubmitError("");
  }, []);

  // Auto-open the exam requested via /studio?exam=<id> (e.g. the dashboard "Practice" button).
  useEffect(() => {
    if (!initialExamId || autoStartedRef.current) return;
    autoStartedRef.current = true;
    const requested = exams.find((exam) => exam.id === initialExamId);
    if (requested && requested.questions.length > 0) {
      startExam(requested);
    }
  }, [initialExamId, exams, startExam]);

  useEffect(() => {
    if (!activeExam) return;
    try {
      window.localStorage.setItem(
        storageKey(activeExam.id),
        JSON.stringify({ drafts, statuses }),
      );
    } catch {
      // storage may be unavailable
    }
  }, [activeExam, drafts, statuses]);

  useEffect(() => {
    if (!endAt) return;
    const tick = () => setRemaining(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endAt]);

  const questions = activeExam?.questions ?? [];
  const totalPossible = questions.reduce((sum, question) => sum + question.points, 0);
  const earned = questions.reduce(
    (sum, question) => sum + (statuses[question.id]?.passed ? question.points : 0),
    0,
  );
  const answeredCount = questions.filter(
    (question) =>
      (statuses[question.id]?.attempts ?? 0) > 0 ||
      (drafts[question.id] ?? "").trim().length > 0,
  ).length;

  const activeQuestion = questions[index];

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter((question) => {
      if (difficulty !== "ALL" && question.difficulty !== difficulty) return false;
      if (!term) return true;
      return (
        question.title.toLowerCase().includes(term) ||
        question.category.toLowerCase().includes(term) ||
        String(question.position + 1) === term.replace("#", "")
      );
    });
  }, [questions, search, difficulty]);

  // Shape of the expected result (columns + row count only) so students know
  // what their query should produce without revealing the answer values.
  const expectedShape = useMemo(() => {
    if (!activeQuestion || engineState !== "ready") return null;
    const run = execute(activeQuestion.referenceSQL);
    if (!run.ok) return null;
    const last = run.results[run.results.length - 1];
    if (!last) return null;
    return { columns: last.columns, rowCount: last.values.length };
  }, [activeQuestion, engineState, execute]);

  const goTo = useCallback((nextIndex: number) => {
    setIndex(nextIndex);
    setExecution(null);
    setBanner(null);
  }, []);

  const recordAttempt = useCallback((question: StudioQuestion, passed: boolean, sql: string) => {
    setStatuses((previous) => {
      const prior = previous[question.id];
      const nextPassed = passed || !!prior?.passed;
      return {
        ...previous,
        [question.id]: {
          passed: nextPassed,
          earned: nextPassed ? question.points : 0,
          attempts: (prior?.attempts ?? 0) + 1,
          submittedSQL: sql,
        },
      };
    });
  }, []);

  const submitQuestion = useCallback(() => {
    if (!activeQuestion) return;
    const sql = (drafts[activeQuestion.id] ?? "").trim();

    if (!sql) {
      setBanner({ passed: false, title: "No query yet", detail: "Write a SQL query before grading." });
      return;
    }

    const checklist = evaluateChecklist(activeQuestion.checklist, sql);
    setChecklistResults({ questionId: activeQuestion.id, items: checklist });
    const student = execute(sql);
    setExecution(student);
    const lastStudent = student.ok ? student.results[student.results.length - 1] : null;

    if (!student.ok) {
      recordAttempt(activeQuestion, false, sql);
      setBanner({ passed: false, title: "SQL error", detail: student.error });
      return;
    }

    if (!lastStudent) {
      recordAttempt(activeQuestion, false, sql);
      setBanner({
        passed: false,
        title: "No result set",
        detail: "Your query did not return a SELECT result table.",
      });
      return;
    }

    const reference = execute(activeQuestion.referenceSQL);
    const lastReference = reference.ok ? reference.results[reference.results.length - 1] : null;

    if (!lastReference) {
      recordAttempt(activeQuestion, false, sql);
      setBanner({
        passed: false,
        title: "Reference query failed",
        detail: reference.ok ? "The reference query returned no rows." : reference.error,
      });
      return;
    }

    const comparison = compareResultSets(lastStudent, lastReference, activeQuestion.orderMatters);
    const unmet = checklist.filter((item) => !item.met);
    const passed = comparison.passed && unmet.length === 0;
    recordAttempt(activeQuestion, passed, sql);

    if (passed) {
      setBanner({
        passed: true,
        title: `Accepted! +${activeQuestion.points} pts`,
        detail: "Your query matched the expected result set.",
      });
    } else if (!comparison.passed) {
      setBanner({ passed: false, title: "Not quite", detail: comparison.reason });
    } else {
      setBanner({
        passed: false,
        title: "Checklist incomplete",
        detail: `Result is correct, but missing: ${unmet.map((item) => item.label).join("; ")}`,
      });
    }
  }, [activeQuestion, drafts, execute, recordAttempt]);

  const finishExam = useCallback(async () => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    setSubmitError("");

    const answers = activeExam.questions.map((question) => ({
      questionId: question.id,
      sql: (statuses[question.id]?.submittedSQL || drafts[question.id] || "").trim(),
    }));

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ examId: activeExam.id, answers }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "Unable to submit exam.");
      }
      setResult(payload as EvaluationResult);
      setExamFinished(true);
      setShowConfirm(false);
      setEndAt(null);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : String(error));
    } finally {
      setSubmitting(false);
    }
  }, [activeExam, drafts, statuses, submitting]);

  useEffect(() => {
    if (!activeExam || !endAt) return;
    if (remaining > 0 || finishedRef.current) return;
    finishedRef.current = true;
    void finishExam();
  }, [activeExam, endAt, remaining, finishExam]);

  if (!activeExam) {
    return (
      <div className="studio-lobby">
        <div className="studio-lobby-head">
          <div>
            <h2>Practice exams</h2>
            <p>
              Every exam runs against a fresh copy of the same in-browser SQLite database. Pick an
              assessment to begin.
            </p>
          </div>
          <span className={`chip ${engineState === "ready" ? "" : "warn-chip"}`}>
            {engineState === "ready"
              ? "SQLite engine ready"
              : engineState === "error"
                ? "SQLite unavailable"
                : "Loading SQLite…"}
          </span>
        </div>

        {engineState === "error" ? (
          <div className="error" style={{ marginTop: 0 }}>
            Could not load the SQLite engine: {engineError}
          </div>
        ) : null}

        {exams.length === 0 ? (
          <div className="studio-empty">
            No exams are available yet. An instructor can publish one from the admin console.
          </div>
        ) : (
          <div className="studio-exam-grid">
            {exams.map((exam) => (
              <article className="studio-exam-card" key={exam.id}>
                <div className="exam-meta">
                  <span className="chip mono">{exam.code}</span>
                  <span className="chip">{exam.status === "PUBLISHED" ? "Published" : "Draft"}</span>
                </div>
                <h3>{exam.title}</h3>
                <p>{exam.course}</p>
                <div className="exam-meta">
                  <span className="chip">{exam.questions.length} questions</span>
                  <span className="chip">
                    {exam.durationMinutes > 0 ? `${exam.durationMinutes} min` : "Untimed"}
                  </span>
                  <span className="chip">Pass {exam.passPercentage}%</span>
                </div>
                <div className="exam-footer">
                  <span className="muted" style={{ fontSize: 11 }}>
                    {exam.questions.reduce((sum, question) => sum + question.points, 0)} total pts
                  </span>
                  <button
                    className="button primary small"
                    type="button"
                    disabled={engineState !== "ready" || exam.questions.length === 0}
                    onClick={() => startExam(exam)}
                    title={exam.questions.length === 0 ? "This exam has no questions yet" : undefined}
                  >
                    Start exam
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (examFinished && result) {
    return (
      <div className="studio-lobby">
        <div className="studio-result-card">
          <span className="chip mono">{activeExam.code}</span>
          <h2>{activeExam.title}</h2>
          <p className="studio-result-score">
            {result.score} <span className="muted">/ {result.total}</span>
          </p>
          <p className={`chip ${result.passed ? "good-chip" : "bad-chip"}`}>
            {result.passed ? "Passed" : "Not passed"} · {result.percentage}%
          </p>
          <div className="studio-actions" style={{ justifyContent: "center" }}>
            <button className="button primary" type="button" onClick={backToLobby}>
              Back to exams
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activeQuestion) {
    return (
      <div className="studio-lobby">
        <div className="studio-empty">This exam has no questions yet.</div>
        <div className="studio-actions" style={{ justifyContent: "center" }}>
          <button className="button primary" type="button" onClick={backToLobby}>
            Back to exams
          </button>
        </div>
      </div>
    );
  }

  const draft = drafts[activeQuestion.id] ?? "";
  const priorStatus = statuses[activeQuestion.id];
  const progress = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <div className="studio-workspace">
      <header className="studio-controls">
        <div className="studio-sidebar-head">
          <button className="button small" type="button" onClick={backToLobby}>
            ← Exams
          </button>
          <span className="chip mono">{activeExam.code}</span>
          {activeExam.durationMinutes > 0 ? (
            <span className={`chip mono ${remaining <= 60 ? "bad-chip" : "warn-chip"}`}>
              <Clock className="h-3.5 w-3.5" />
              {formatTime(remaining)}
            </span>
          ) : (
            <span className="chip">Untimed</span>
          )}
          <span className="studio-control-count">
            {answeredCount} of {questions.length} answered
          </span>
        </div>

        <div className="studio-progress">
          <div className="studio-progress-label">
            <span>Exam progress</span>
            <span>
              {earned}/{totalPossible} points
            </span>
          </div>
          <div
            className="studio-progress-bar"
            role="progressbar"
            aria-label="Exam progress"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={answeredCount}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="studio-control-navigation">
          <div className="studio-filters">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a question"
              aria-label="Search questions"
            />
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              aria-label="Filter by difficulty"
            >
              <option value="ALL">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="studio-question-list" aria-label="Exam questions">
            {filteredQuestions.length === 0 ? (
              <p className="muted studio-hint">No questions match this filter.</p>
            ) : (
              filteredQuestions.map((question) => {
                const questionIndex = questions.indexOf(question);
                const status = statuses[question.id];
                const className = [
                  "studio-pill",
                  questionIndex === index ? "active" : "",
                  status?.passed ? "passed" : "",
                  status && status.attempts > 0 && !status.passed ? "attempted" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <button
                    key={question.id}
                    type="button"
                    className={className}
                    onClick={() => goTo(questionIndex)}
                    title={`${question.title} (${question.difficulty})`}
                    aria-current={questionIndex === index ? "step" : undefined}
                  >
                    <span className="studio-pill-num">{question.position + 1}</span>
                    <span className="studio-pill-title">{question.title}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </header>

      <aside className="studio-sidebar">
        <div className="studio-sidebar-section">
          <h3>Database schema</h3>
          <SchemaExplorer db={database} ready={engineState === "ready"} />
        </div>
      </aside>

      <section className="studio-main">
        <header className="studio-question-head">
          <div>
            <div className="exam-meta">
              <span className="chip mono">Q{activeQuestion.position + 1}</span>
              <span className="chip">{activeQuestion.difficulty}</span>
              <span className="chip">{activeQuestion.points} pts</span>
              <span className="chip">{activeQuestion.category}</span>
            </div>
            <h2>{activeQuestion.title}</h2>
          </div>
          {priorStatus?.passed ? <span className="chip good-chip">Solved</span> : null}
        </header>

        <p className="studio-prompt">{activeQuestion.prompt}</p>

        <div className="studio-expectation">
          <span className="studio-expectation-label">Expected output</span>
          {expectedShape ? (
            <>
              <span>
                {expectedShape.rowCount} row{expectedShape.rowCount === 1 ? "" : "s"}
              </span>
              <span className="studio-expectation-columns">
                {expectedShape.columns.map((column) => (
                  <span className="chip mono" key={column}>
                    {column}
                  </span>
                ))}
              </span>
            </>
          ) : (
            <span className="muted">Loading expected output…</span>
          )}
        </div>

        <details className="studio-grading-details">
          <summary>How grading works</summary>
          <ul className="studio-brief-list">
            <li>Your result set must match the expected values and columns exactly.</li>
            <li>
              Row order{" "}
              {activeQuestion.orderMatters
                ? "matters — include the right ORDER BY."
                : "does not matter."}
            </li>
            <li>
              This question is worth {activeQuestion.points} point
              {activeQuestion.points === 1 ? "" : "s"}. Only a passing attempt scores.
            </li>
            {activeQuestion.checklist.length > 0 ? (
              <li>Your SQL must also meet every listed requirement.</li>
            ) : null}
          </ul>
        </details>

        {activeQuestion.checklist.length > 0 ? (
          <section className="studio-brief-block">
            <h4>Requirements checklist</h4>
            <ul className="studio-checklist">
              {activeQuestion.checklist.map((item, itemIndex) => {
                const graded =
                  checklistResults?.questionId === activeQuestion.id
                    ? checklistResults.items[itemIndex]
                    : null;
                return (
                  <li key={`${item.label}-${itemIndex}`} className={graded ? (graded.met ? "met" : "unmet") : ""}>
                    <span aria-hidden>{graded ? (graded.met ? "☑" : "☐") : "◻"}</span> {item.label}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {activeQuestion.hint ? (
          <details className="studio-hint-box">
            <summary>Show hint</summary>
            <p>{activeQuestion.hint}</p>
          </details>
        ) : null}

        <div className="studio-editor">
          <div className="studio-editor-bar">
            <span className="flex items-center gap-2">
              <span className="editor-dot bg-rose-400" />
              <span className="editor-dot bg-amber-400" />
              <span className="editor-dot bg-emerald-400" />
              <span className="ml-2 font-mono text-xs font-semibold text-slate-600">
                solution_q{activeQuestion.position + 1}.sql
              </span>
            </span>
            <span className="studio-editor-shortcut">Ctrl / Cmd + Enter to run</span>
          </div>
          <textarea
            value={draft}
            spellCheck={false}
            placeholder="SELECT name, gpa FROM students WHERE gpa >= 3.5;"
            onChange={(event) =>
              setDrafts((previous) => ({
                ...previous,
                [activeQuestion.id]: event.target.value,
              }))
            }
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                setExecution(execute((drafts[activeQuestion.id] ?? "").trim()));
              }
            }}
          />
        </div>

        <div className="studio-actions">
          <button
            className="button accent"
            type="button"
            onClick={() => setExecution(execute(draft.trim()))}
          >
            <Play className="h-3 w-3 fill-current" />
            Run query
          </button>
          <button className="button primary" type="button" onClick={submitQuestion}>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Submit for grading
          </button>
          <div className="studio-nav">
            <button
              className="button small"
              type="button"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
            >
              Prev
            </button>
            <button
              className="button small"
              type="button"
              disabled={index >= questions.length - 1}
              onClick={() => goTo(index + 1)}
            >
              Next
            </button>
          </div>
        </div>

        {banner ? (
          <div className={`studio-banner ${banner.passed ? "good" : "bad"}`}>
            <strong>{banner.title}</strong>
            <span>{banner.detail}</span>
          </div>
        ) : null}

        <div className="studio-results-panel">
          <div className="studio-panel-title">
            <span>Query output</span>
            {priorStatus?.attempts ? (
              <span className="muted" style={{ fontSize: 11 }}>
                {priorStatus.attempts} attempt{priorStatus.attempts === 1 ? "" : "s"}
              </span>
            ) : null}
          </div>
          <ResultsTable execution={execution} />
        </div>

        {submitError ? <div className="error">{submitError}</div> : null}

        <div className="studio-submit-row">
          <button className="button primary" type="button" onClick={() => setShowConfirm(true)}>
            Finish &amp; submit exam
          </button>
        </div>
      </section>

      {showConfirm ? (
        <div className="studio-modal-backdrop" role="dialog" aria-modal="true">
          <div className="studio-modal">
            <h3>Submit {activeExam.code}?</h3>
            <p className="muted">
              {questions.length - answeredCount > 0
                ? `${questions.length - answeredCount} question(s) still have no answer. Unanswered questions score zero.`
                : "All questions have an answer. Your exam will be graded now."}
            </p>
            {submitError ? <div className="error">{submitError}</div> : null}
            <div className="studio-actions" style={{ justifyContent: "flex-end" }}>
              <button
                className="button small"
                type="button"
                onClick={() => setShowConfirm(false)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                className="button primary small"
                type="button"
                onClick={() => void finishExam()}
                disabled={submitting}
              >
                {submitting ? "Grading…" : "Submit exam"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
