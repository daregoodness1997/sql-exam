import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { QuestionFields } from "@/components/question-fields";
import { requireRole, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { saveQuestionToBankAction } from "../bank/actions";
import {
  createQuestionAction,
  deleteQuestionAction,
  updateQuestionAction,
} from "./actions";

export const dynamic = "force-dynamic";

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ examId?: string }>;
}) {
  const { profile } = await requireRole([Role.ADMIN, Role.INSTRUCTOR]);
  const exams = await prisma.exam.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { questions: true } } },
  });

  if (exams.length === 0) {
    return (
      <>
        <AppHeader
          name={profile.name}
          role={profile.role}
          roleLabel={roleLabel(profile.role)}
          isStaff
          active="admin"
        />
        <main className="page">
          <div className="mb-6">
            <h1 className="hero-title">
              Question <span className="accent">Manager</span>
            </h1>
            <p className="hero-sub">Create an exam first, then add questions to it.</p>
          </div>
          <div className="panel">
            <p className="muted" style={{ margin: 0 }}>
              No exams exist yet. <Link className="table-link" href="/admin">Create an exam</Link> before adding questions.
            </p>
          </div>
        </main>
      </>
    );
  }

  const { examId } = await searchParams;
  const selectedExam = exams.find((exam) => exam.id === examId) ?? exams[0];
  const questions = await prisma.question.findMany({
    where: { examId: selectedExam.id },
    orderBy: { position: "asc" },
  });

  return (
    <>
      <AppHeader
        name={profile.name}
        role={profile.role}
        roleLabel={roleLabel(profile.role)}
        isStaff
        active="admin"
      />
      <main className="page space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="hero-title">
              Question <span className="accent">Manager</span>
            </h1>
            <p className="hero-sub">CRUD for the questions in every exam, graded against reference SQL.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link className="button" href="/admin/bank">Question bank</Link>
            <Link className="button primary" href="/admin">Admin Console</Link>
          </div>
        </div>

      <section className="panel">
        <form method="get" action="/admin/questions" className="inline-form">
          <label htmlFor="examId" className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
            Exam
          </label>
          <select id="examId" name="examId" defaultValue={selectedExam.id} style={{ minWidth: 320 }}>
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.code} · {exam.title} ({exam._count.questions} questions)
              </option>
            ))}
          </select>
          <button className="button small" type="submit">Load</button>
          <span className="chip">{selectedExam.status === "PUBLISHED" ? "Published" : "Draft"}</span>
          <span className="chip">{selectedExam.course}</span>
        </form>
      </section>

      <details className="panel question-editor" open>
        <summary>
          <strong>Add question</strong>
          <span className="muted"> · {selectedExam.code}</span>
        </summary>
        <form action={createQuestionAction} className="stack" style={{ marginTop: 14 }}>
          <input type="hidden" name="examId" value={selectedExam.id} />
          <QuestionFields idPrefix="new" />
          <div>
            <button className="button primary" type="submit">Add question</button>
          </div>
        </form>
      </details>

      <div className="section-title">
        <div>
          <h2>Questions in {selectedExam.code}</h2>
          <p>{questions.length} total · edit in place or delete</p>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="panel">
          <p className="muted" style={{ margin: 0 }}>
            This exam has no questions yet. Add the first one above.
          </p>
        </div>
      ) : (
        <div className="stack">
          {questions.map((question) => (
            <article className="panel" key={question.id}>
              <div className="question-head">
                <div>
                  <div className="exam-meta">
                    <span className="chip mono">#{question.position + 1}</span>
                    <span className="chip">{question.difficulty}</span>
                    <span className="chip">{question.points} pts</span>
                    <span className="chip">{question.category}</span>
                    {question.orderMatters ? <span className="chip">Order matters</span> : null}
                  </div>
                  <h3 className="question-title">{question.title}</h3>
                </div>
                <div className="row-actions">
                  <form action={saveQuestionToBankAction}>
                    <input type="hidden" name="questionId" value={question.id} />
                    <button className="button small" type="submit">Save to bank</button>
                  </form>
                  <form action={deleteQuestionAction}>
                    <input type="hidden" name="questionId" value={question.id} />
                    <ConfirmSubmitButton message={`Delete "${question.title}"? This cannot be undone.`}>
                      Delete
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>

              <p className="muted question-prompt">{question.prompt}</p>
              {question.hint ? (
                <p className="muted" style={{ margin: "0 0 8px", fontSize: 12 }}>
                  <strong>Hint:</strong> {question.hint}
                </p>
              ) : null}

              <details className="question-editor">
                <summary>Reference SQL</summary>
                <pre className="code-block">{question.referenceSQL}</pre>
              </details>

              <details className="question-editor">
                <summary>Edit question</summary>
                <form action={updateQuestionAction} className="stack" style={{ marginTop: 14 }}>
                  <input type="hidden" name="questionId" value={question.id} />
                  <QuestionFields question={question} idPrefix={`q-${question.id}`} />
                  <div>
                    <button className="button primary" type="submit">Save changes</button>
                  </div>
                </form>
              </details>
            </article>
          ))}
        </div>
      )}
      </main>
    </>
  );
}
