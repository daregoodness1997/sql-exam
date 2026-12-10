import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { QuestionFields } from "@/components/question-fields";
import { SignOutButton } from "@/components/sign-out-button";
import { requireRole, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import {
  deleteExamAction,
  setExamStatusAction,
  updateExamAction,
} from "../../actions";
import { createQuestionAction } from "../../questions/actions";

export const dynamic = "force-dynamic";

export default async function ExamEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile } = await requireRole([Role.ADMIN, Role.INSTRUCTOR]);
  const { id } = await params;

  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { position: "asc" } },
      _count: { select: { submissions: true } },
      author: true,
    },
  });
  if (!exam) notFound();

  const bankCount = await prisma.questionBankItem.count();
  const isAdmin = profile.role === Role.ADMIN;

  return (
    <main className="page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">SF</span>
          <div>
            <h1>{exam.code}</h1>
            <p>{exam.title} · {exam.course}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <span className={isAdmin ? "chip admin" : "chip instructor"}>
            {roleLabel(profile.role)}
          </span>
          <Link className="button small" href="/admin">Admin</Link>
          <Link className="button small" href="/admin/bank">Question bank</Link>
          <Link className="button small" href={`/admin/questions?examId=${exam.id}`}>
            Manage questions
          </Link>
          <SignOutButton />
        </div>
      </header>

      <section className="panel">
        <div className="inline-form">
          <span className="chip">{exam.status === "PUBLISHED" ? "Published" : "Draft"}</span>
          <span className="chip">{exam.questions.length} questions</span>
          <span className="chip">{exam._count.submissions} submissions</span>
          <span className="chip">{bankCount} bank questions</span>
          <span className="muted" style={{ fontSize: 12 }}>
            {exam.author?.name ? `Created by ${exam.author.name}` : "No author"}
          </span>
        </div>
        <div className="inline-form" style={{ marginTop: 12 }}>
          <form action={setExamStatusAction} className="inline-form">
            <input type="hidden" name="examId" value={exam.id} />
            <input
              type="hidden"
              name="status"
              value={exam.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"}
            />
            <button className="button small primary" type="submit">
              {exam.status === "PUBLISHED" ? "Unpublish exam" : "Publish exam"}
            </button>
          </form>
          <Link className="button small" href={`/admin/questions?examId=${exam.id}`}>
            Edit questions
          </Link>
          <Link className="button small" href={`/admin/bank?examId=${exam.id}`}>
            Add from bank
          </Link>
          {isAdmin ? (
            <form action={deleteExamAction} style={{ marginLeft: "auto" }}>
              <input type="hidden" name="examId" value={exam.id} />
              <ConfirmSubmitButton message={`Delete exam "${exam.code}" and all of its questions/submissions?`}>
                Delete exam
              </ConfirmSubmitButton>
            </form>
          ) : null}
        </div>
      </section>

      <div className="grid two" style={{ marginTop: 16 }}>
        <section className="panel">
          <div className="section-title" style={{ marginTop: 0 }}>
            <div>
              <h2>Edit exam</h2>
              <p>Update the exam details or change its publish state.</p>
            </div>
          </div>
          <form action={updateExamAction} className="stack">
            <input type="hidden" name="examId" value={exam.id} />
            <div className="field">
              <label htmlFor="title">Title</label>
              <input id="title" name="title" defaultValue={exam.title} required />
            </div>
            <div className="field">
              <label htmlFor="course">Course</label>
              <input id="course" name="course" defaultValue={exam.course} required />
            </div>
            <div className="field">
              <label htmlFor="code">Share code</label>
              <input id="code" name="code" defaultValue={exam.code} className="mono" required />
            </div>
            <div className="grid three">
              <div className="field">
                <label htmlFor="durationMinutes">Minutes</label>
                <input
                  id="durationMinutes"
                  name="durationMinutes"
                  type="number"
                  min={0}
                  defaultValue={exam.durationMinutes}
                />
              </div>
              <div className="field">
                <label htmlFor="passPercentage">Pass %</label>
                <input
                  id="passPercentage"
                  name="passPercentage"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={exam.passPercentage}
                />
              </div>
              <div className="field">
                <label htmlFor="status">Status</label>
                <select id="status" name="status" defaultValue={exam.status}>
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>
            </div>
            <button className="button primary" type="submit">Save exam</button>
          </form>
        </section>

        <section className="panel">
          <div className="section-title" style={{ marginTop: 0 }}>
            <div>
              <h2>Exam state</h2>
              <p>Publish only when the questions are ready for students.</p>
            </div>
          </div>
          <div className="stack">
            <div>
              <span className="chip">{exam.status === "PUBLISHED" ? "Published" : "Draft"}</span>
              <p className="muted" style={{ margin: "8px 0 0", fontSize: 12 }}>
                {exam.status === "PUBLISHED"
                  ? "Students can see this exam. Unpublish it to hide it again."
                  : "Only staff can see this exam. Publish it when it is ready."}
              </p>
            </div>
            {exam.questions.length === 0 ? (
              <p className="muted" style={{ margin: 0, fontSize: 12 }}>
                This exam has no questions yet. Add or import questions before publishing.
              </p>
            ) : null}
            <form action={setExamStatusAction}>
              <input type="hidden" name="examId" value={exam.id} />
              <input
                type="hidden"
                name="status"
                value={exam.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"}
              />
              <button className="button" type="submit">
                {exam.status === "PUBLISHED" ? "Unpublish exam" : "Publish exam"}
              </button>
            </form>
          </div>
        </section>
      </div>

      <div className="section-title">
        <div>
          <h2>Questions</h2>
          <p>{exam.questions.length} in this exam · add directly or import from the bank</p>
        </div>
        <Link className="button small" href={`/admin/bank?examId=${exam.id}`}>
          Import from bank
        </Link>
      </div>

      <details className="panel question-editor" open>
        <summary>
          <strong>Add question to this exam</strong>
        </summary>
        <form action={createQuestionAction} className="stack" style={{ marginTop: 14 }}>
          <input type="hidden" name="examId" value={exam.id} />
          <QuestionFields idPrefix={`exam-${exam.id}-new`} />
          <div>
            <button className="button primary" type="submit">Add question</button>
          </div>
        </form>
      </details>

      {exam.questions.length === 0 ? (
        <div className="panel" style={{ marginTop: 16 }}>
          <p className="muted" style={{ margin: 0 }}>
            No questions yet. Add one above or import from the question bank.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Title</th>
                <th>Category</th>
                <th>Difficulty</th>
                <th>Points</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {exam.questions.map((question) => (
                <tr key={question.id}>
                  <td className="mono">{question.position + 1}</td>
                  <td>{question.title}</td>
                  <td className="muted">{question.category}</td>
                  <td>{question.difficulty}</td>
                  <td className="mono">{question.points}</td>
                  <td>
                    <Link
                      className="table-link"
                      href={`/admin/questions?examId=${exam.id}`}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
