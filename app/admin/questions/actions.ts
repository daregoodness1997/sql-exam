"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { parseQuestionForm } from "@/lib/question-input";

function refreshQuestionViews() {
  revalidatePath("/admin");
  revalidatePath("/admin/questions");
  revalidatePath("/");
}

export async function createQuestionAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const examId = String(formData.get("examId") ?? "");
  const exam = await prisma.exam.findUnique({ where: { id: examId } });
  if (!exam) throw new Error("Exam not found");

  const input = parseQuestionForm(formData);
  const max = await prisma.question.aggregate({
    where: { examId },
    _max: { position: true },
  });
  const position = input.position ?? (max._max.position ?? -1) + 1;

  await prisma.question.create({
    data: {
      examId,
      title: input.title,
      prompt: input.prompt,
      category: input.category,
      difficulty: input.difficulty,
      points: input.points,
      referenceSQL: input.referenceSQL,
      hint: input.hint,
      orderMatters: input.orderMatters,
      checklist: input.checklist,
      position,
    },
  });

  refreshQuestionViews();
}

export async function updateQuestionAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const id = String(formData.get("questionId") ?? "");
  const existing = await prisma.question.findUnique({ where: { id } });
  if (!existing) throw new Error("Question not found");

  const input = parseQuestionForm(formData);

  await prisma.question.update({
    where: { id },
    data: {
      title: input.title,
      prompt: input.prompt,
      category: input.category,
      difficulty: input.difficulty,
      points: input.points,
      referenceSQL: input.referenceSQL,
      hint: input.hint,
      orderMatters: input.orderMatters,
      checklist: input.checklist,
      position: input.position ?? existing.position,
    },
  });

  refreshQuestionViews();
}

export async function deleteQuestionAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const id = String(formData.get("questionId") ?? "");
  if (!id) throw new Error("Question id is required");

  await prisma.question.delete({ where: { id } });
  refreshQuestionViews();
}
