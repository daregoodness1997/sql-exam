"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { parseQuestionForm } from "@/lib/question-input";

function refreshBankViews(examId?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/bank");
  if (examId) revalidatePath(`/admin/exams/${examId}`);
}

export async function createBankQuestionAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const input = parseQuestionForm(formData);
  await prisma.questionBankItem.create({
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
    },
  });

  refreshBankViews();
}

export async function updateBankQuestionAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const id = String(formData.get("bankItemId") ?? "");
  const existing = await prisma.questionBankItem.findUnique({ where: { id } });
  if (!existing) throw new Error("Bank question not found");

  const input = parseQuestionForm(formData);
  await prisma.questionBankItem.update({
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
    },
  });

  refreshBankViews();
}

export async function deleteBankQuestionAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const id = String(formData.get("bankItemId") ?? "");
  if (!id) throw new Error("Bank question id is required");

  await prisma.questionBankItem.delete({ where: { id } });
  refreshBankViews();
}

export async function addBankQuestionToExamAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const bankItemId = String(formData.get("bankItemId") ?? "");
  const examId = String(formData.get("examId") ?? "");
  if (!bankItemId || !examId) throw new Error("Question and exam are required");

  const [bankItem, exam] = await Promise.all([
    prisma.questionBankItem.findUnique({ where: { id: bankItemId } }),
    prisma.exam.findUnique({ where: { id: examId } }),
  ]);
  if (!bankItem) throw new Error("Bank question not found");
  if (!exam) throw new Error("Exam not found");

  const max = await prisma.question.aggregate({
    where: { examId },
    _max: { position: true },
  });

  await prisma.question.create({
    data: {
      examId,
      title: bankItem.title,
      prompt: bankItem.prompt,
      category: bankItem.category,
      difficulty: bankItem.difficulty,
      points: bankItem.points,
      referenceSQL: bankItem.referenceSQL,
      hint: bankItem.hint,
      orderMatters: bankItem.orderMatters,
      checklist: bankItem.checklist ?? [],
      position: (max._max.position ?? -1) + 1,
    },
  });

  refreshBankViews(examId);
  revalidatePath("/admin/questions");
  revalidatePath("/");
}

export async function saveQuestionToBankAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const questionId = String(formData.get("questionId") ?? "");
  if (!questionId) throw new Error("Question id is required");

  const question = await prisma.question.findUnique({ where: { id: questionId } });
  if (!question) throw new Error("Question not found");

  await prisma.questionBankItem.create({
    data: {
      title: question.title,
      prompt: question.prompt,
      category: question.category,
      difficulty: question.difficulty,
      points: question.points,
      referenceSQL: question.referenceSQL,
      hint: question.hint,
      orderMatters: question.orderMatters,
      checklist: question.checklist ?? [],
    },
  });

  refreshBankViews(question.examId);
  revalidatePath("/admin/questions");
}
