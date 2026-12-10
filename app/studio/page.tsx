import { SqlStudio } from "@/components/studio/sql-studio";
import { AppHeader } from "@/components/app-header";
import { canManageExams, requireProfile, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { ExamStatus } from "@/lib/generated/prisma/enums";
import { toChecklist } from "@/lib/sql/checklist";
import type { StudioExam } from "@/lib/sql/types";

export const dynamic = "force-dynamic";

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
      <AppHeader
        name={profile.name}
        role={profile.role}
        roleLabel={roleLabel(profile.role)}
        isStaff={isStaff}
        active="studio"
      />
      <div className="studio-body">
        <SqlStudio exams={studioExams} initialExamId={requestedExamId} />
      </div>
    </main>
  );
}
