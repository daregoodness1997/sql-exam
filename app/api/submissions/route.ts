import { prisma } from "@/lib/db";
import { getSessionProfile } from "@/lib/auth/rbac";
import { ExamStatus, Role } from "@/lib/generated/prisma/enums";
import { toChecklist } from "@/lib/sql/checklist";
import { gradeExam } from "@/lib/sql/server";
import type { StudioAnswer } from "@/lib/sql/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const current = await getSessionProfile();
  if (!current) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const examId = typeof body.examId === "string" ? body.examId : "";
  if (!examId) {
    return Response.json({ error: "examId is required" }, { status: 400 });
  }

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { questions: { orderBy: { position: "asc" } } },
  });
  if (!exam) {
    return Response.json({ error: "Exam not found" }, { status: 404 });
  }
  if (current.profile.role === Role.STUDENT && exam.status !== ExamStatus.PUBLISHED) {
    return Response.json({ error: "Exam is not published" }, { status: 403 });
  }

  const rawAnswers = Array.isArray(body.answers) ? body.answers : [];
  const answers: StudioAnswer[] = rawAnswers
    .filter(
      (answer): answer is StudioAnswer =>
        !!answer &&
        typeof answer === "object" &&
        typeof (answer as StudioAnswer).questionId === "string" &&
        typeof (answer as StudioAnswer).sql === "string",
    )
    .map((answer) => ({ questionId: answer.questionId, sql: answer.sql }));

  const evaluation = await gradeExam(
    {
      passPercentage: exam.passPercentage,
      questions: exam.questions.map((question) => ({
        id: question.id,
        points: question.points,
        referenceSQL: question.referenceSQL,
        orderMatters: question.orderMatters,
        checklist: toChecklist(question.checklist),
      })),
    },
    answers,
  );

  const submission = await prisma.submission.create({
    data: {
      examId: exam.id,
      studentId: current.profile.id,
      score: evaluation.score,
      total: evaluation.total,
      passed: evaluation.passed,
    },
  });

  return Response.json({ ...evaluation, submissionId: submission.id });
}
