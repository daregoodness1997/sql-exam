import Link from "next/link";
import { SqlStudio } from "@/components/studio/sql-studio";
import { SignOutButton } from "@/components/sign-out-button";
import { canManageExams, requireProfile, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { ExamStatus } from "@/lib/generated/prisma/enums";
import { toChecklist } from "@/lib/sql/checklist";
import type { StudioExam } from "@/lib/sql/types";

export const dynamic = "force-dynamic";

function roleClass(role: string) {
  return role === "ADMIN" ? "chip admin" : role === "INSTRUCTOR" ? "chip instructor" : "chip student";
}

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ exam?: string }>;
}) {
  const { exam: requestedExamId } = await searchParams;
  const { profile } = await requireProfile();
  const isStaff = canManageExams(profile.role);

  const exams = await prisma.exam.findMany({
    where: isStaff ? undefined : { status: ExamStatus.PUBLISHED },
    orderBy: { createdAt: "desc" },
    include: { questions: { orderBy: { position: "asc" } } },
  });

  const studioExams: StudioExam[] = exams.map((exam) => ({
    id: exam.id,
    title: exam.title,
    course: exam.course,
    code: exam.code,
    durationMinutes: exam.durationMinutes,
    passPercentage: exam.passPercentage,
    status: exam.status,
    questions: exam.questions.map((question) => ({
      id: question.id,
      title: question.title,
      prompt: question.prompt,
      category: question.category,
      difficulty: question.difficulty,
      points: question.points,
      referenceSQL: question.referenceSQL,
      hint: question.hint,
      orderMatters: question.orderMatters,
      checklist: toChecklist(question.checklist),
      position: question.position,
    })),
  }));

  return (
    <main className="studio-shell">
      <div className="studio-bar">
        <div className="studio-bar-left">
          <Link className="button small" href="/">
            ← Dashboard
          </Link>
          <div className="brand">
            <span className="brand-mark">SF</span>
            <div>
              <h1>SQLForge Studio</h1>
              <p>In-browser SQLite · graded against reference queries</p>
            </div>
          </div>
        </div>
        <div className="topbar-actions">
          <span className={roleClass(profile.role)}>{roleLabel(profile.role)}</span>
          <span className="chip">{profile.name}</span>
          {isStaff ? (
            <Link className="button small" href="/admin">
              Admin
            </Link>
          ) : null}
          <SignOutButton />
        </div>
      </div>
      <div className="studio-body">
        <SqlStudio exams={studioExams} initialExamId={requestedExamId} />
      </div>
    </main>
  );
}
