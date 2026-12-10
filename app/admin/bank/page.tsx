import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { QuestionFields } from "@/components/question-fields";
import { requireRole, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { QUESTION_CATEGORIES } from "@/lib/question-categories";
import {
  addBankQuestionToExamAction,
  createBankQuestionAction,
  deleteBankQuestionAction,
  updateBankQuestionAction,
} from "./actions";

export const dynamic = "force-dynamic";

export default async function BankPage({
  searchParams,
}: {
  searchParams: Promise<{ examId?: string; q?: string; category?: string }>;
}) {
  const { profile } = await requireRole([Role.ADMIN, Role.INSTRUCTOR]);
  const params = await searchParams;
  const q = String(params.q ?? "").trim();
  const category = String(params.category ?? "").trim();

  const exams = await prisma.exam.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { questions: true } } },
  });
  const targetExam = exams.find((exam) => exam.id === params.examId) ?? exams[0];

  const items = await prisma.questionBankItem.findMany({
    where: {
      category: category || undefined,
      OR: q
        ? [
            { title: { contains: q, mode: "insensitive" } },
            { prompt: { contains: q, mode: "insensitive" } },
            { category: { contains: q, mode: "insensitive" } },
          ]
        : undefined,
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <AppHeader
        name={profile.name}
        role={profile.role}
        roleLabel={roleLabel(profile.role)}
        isStaff
        active="bank"
      />
      <main className="page space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="hero-title">
              SQL Question <span className="accent">Bank</span>
            </h1>
            <p className="hero-sub">
              Reusable SQL assessment prompts with automated test assertions. Edit a bank
              item once, then add a copy to as many exams as you need.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link className="button" href="/admin/questions">Manage questions</Link>
            <Link className="button primary" href="/admin">Admin Console</Link>
          </div>
        </div>

      {targetExam ? (
        <section className="panel">
          <div className="inline-form">
            <span className="chip">Target exam</span>
            <strong>{targetExam.code}</strong>
            <span className="muted">{targetExam.title}</span>
            <span className="chip">{targetExam._count.questions} questions</span>
            <Link
              className="button small"
              href={`/admin/questions?examId=${targetExam.id}`}
            >
              Open question editor
            </Link>
          </div>
        </section>
      ) : (
        <section className="panel">
          <p className="muted" style={{ margin: 0 }}>
            No exams exist yet. <Link className="table-link" href="/admin">Create an exam</Link> before adding bank
            questions to one.
          </p>
        </section>
      )}

      <details className="panel question-editor" open>
        <summary>
          <strong>Add to question bank</strong>
          <span className="muted"> · saved independently of any exam</span>
        </summary>
        <form action={createBankQuestionAction} className="stack" style={{ marginTop: 14 }}>
          <QuestionFields idPrefix="bank-new" showPosition={false} />
          <div>
            <button className="button primary" type="submit">Add bank question</button>
          </div>
        </form>
      </details>

      <section className="panel">
        <form method="get" action="/admin/bank" className="inline-form">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search title, prompt or category"
            style={{ minWidth: 280 }}
          />
          <select name="category" defaultValue={category} style={{ minWidth: 240 }}>
            <option value="">All categories</option>
            {QUESTION_CATEGORIES.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          {targetExam ? <input type="hidden" name="examId" value={targetExam.id} /> : null}
          <button className="button small" type="submit">Filter</button>
          {q || category ? (
            <Link
              className="button small"
              href={targetExam ? `/admin/bank?examId=${targetExam.id}` : "/admin/bank"}
            >
              Clear
            </Link>
          ) : null}
          <span className="chip">{items.length} saved</span>
        </form>
      </section>

      <div className="section-title">
        <div>
          <h2>Bank questions</h2>
          <p>Edit a bank item once, then add a copy to as many exams as you need.</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="panel">
          <p className="muted" style={{ margin: 0 }}>
            {q || category
              ? "No bank questions match this filter."
              : "The bank is empty. Add your first reusable question above."}
          </p>
        </div>
      ) : (
        <div className="stack">
          {items.map((item) => (
            <article className="panel" key={item.id}>
              <div className="question-head">
                <div>
                  <div className="exam-meta">
                    <span className="chip">{item.difficulty}</span>
                    <span className="chip">{item.points} pts</span>
                    <span className="chip">{item.category}</span>
                    {item.orderMatters ? <span className="chip">Order matters</span> : null}
                  </div>
                  <h3 className="question-title">{item.title}</h3>
                </div>
                <form action={deleteBankQuestionAction}>
                  <input type="hidden" name="bankItemId" value={item.id} />
                  <ConfirmSubmitButton
                    message={`Delete "${item.title}" from the question bank?`}
                  >
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </div>

              <p className="muted question-prompt">{item.prompt}</p>
              {item.hint ? (
                <p className="muted" style={{ margin: "0 0 8px", fontSize: 12 }}>
                  <strong>Hint:</strong> {item.hint}
                </p>
              ) : null}

              <details className="question-editor">
                <summary>Reference SQL</summary>
                <pre className="code-block">{item.referenceSQL}</pre>
              </details>

              {exams.length > 0 ? (
                <form action={addBankQuestionToExamAction} className="inline-form" style={{ marginTop: 10 }}>
                  <input type="hidden" name="bankItemId" value={item.id} />
                  <select name="examId" defaultValue={targetExam?.id} style={{ minWidth: 300 }}>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.code} · {exam.title} ({exam._count.questions} questions)
                      </option>
                    ))}
                  </select>
                  <button className="button small primary" type="submit">Add to exam</button>
                </form>
              ) : null}

              <details className="question-editor">
                <summary>Edit bank question</summary>
                <form action={updateBankQuestionAction} className="stack" style={{ marginTop: 14 }}>
                  <input type="hidden" name="bankItemId" value={item.id} />
                  <QuestionFields question={item} idPrefix={`bank-${item.id}`} showPosition={false} />
                  <div>
                    <button className="button primary" type="submit">Save bank question</button>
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
