import { getSessionProfile, canManageExams } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { ExamStatus } from "@/lib/generated/prisma/enums";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const current = await getSessionProfile();
  if (!current) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isStaff = canManageExams(current.profile.role);
  const exams = await prisma.exam.findMany({
    where: isStaff ? undefined : { status: ExamStatus.PUBLISHED },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { questions: true, submissions: true } } },
  });

  return Response.json({ viewerRole: current.profile.role, exams });
}

export async function POST(request: Request) {
  const current = await getSessionProfile();
  if (!current) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageExams(current.profile.role)) {
    return Response.json({ error: "Forbidden: instructor role required" }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const course = typeof body.course === "string" ? body.course.trim() : "";
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";

  if (!title || !course || !code) {
    return Response.json({ error: "title, course and code are required" }, { status: 400 });
  }

  try {
    const exam = await prisma.exam.create({
      data: {
        title,
        course,
        code,
        durationMinutes: Number(body.durationMinutes ?? 0) || 0,
        passPercentage: Number(body.passPercentage ?? 70) || 70,
        status: body.status === "PUBLISHED" ? ExamStatus.PUBLISHED : ExamStatus.DRAFT,
        authorId: current.profile.id,
      },
    });

    return Response.json({ exam }, { status: 201 });
  } catch {
    return Response.json({ error: "Exam code already exists" }, { status: 409 });
  }
}
