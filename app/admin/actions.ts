"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { ExamStatus, Role } from "@/lib/generated/prisma/enums";

export async function createExamAction(formData: FormData) {
  const { profile } = await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const title = String(formData.get("title") ?? "").trim();
  const course = String(formData.get("course") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const durationMinutes = Number(formData.get("durationMinutes") ?? 0) || 0;
  const passPercentage = Number(formData.get("passPercentage") ?? 70) || 70;
  const status = formData.get("status") === "PUBLISHED" ? ExamStatus.PUBLISHED : ExamStatus.DRAFT;

  if (!title || !course || !code) {
    throw new Error("Title, course and code are required");
  }

  const exam = await prisma.exam.create({
    data: {
      title,
      course,
      code,
      durationMinutes,
      passPercentage,
      status,
      authorId: profile.id,
    },
  });

  revalidatePath("/admin");
  redirect(`/admin/exams/${exam.id}`);
}

export async function updateRoleAction(formData: FormData) {
  await requireRole([Role.ADMIN]);

  const id = String(formData.get("profileId") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  const validRoles = new Set<Role>(Object.values(Role) as Role[]);

  if (!id || !validRoles.has(role)) {
    throw new Error("Invalid profile or role");
  }

  const target = await prisma.profile.findUnique({ where: { id } });
  if (!target) throw new Error("Profile not found");

  if (target.role === Role.ADMIN && role !== Role.ADMIN) {
    const admins = await prisma.profile.count({ where: { role: Role.ADMIN } });
    if (admins <= 1) throw new Error("Cannot demote the last admin");
  }

  await prisma.profile.update({ where: { id }, data: { role } });
  revalidatePath("/admin");
}

export async function updateExamAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const id = String(formData.get("examId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const course = String(formData.get("course") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const durationMinutes = Math.max(0, Number(formData.get("durationMinutes") ?? 0) || 0);
  const passPercentage = Math.min(100, Math.max(0, Number(formData.get("passPercentage") ?? 70) || 70));
  const status = formData.get("status") === "PUBLISHED" ? ExamStatus.PUBLISHED : ExamStatus.DRAFT;

  if (!id || !title || !course || !code) {
    throw new Error("Exam id, title, course and code are required");
  }

  const exam = await prisma.exam.update({
    where: { id },
    data: { title, course, code, durationMinutes, passPercentage, status },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/exams/${exam.id}`);
  revalidatePath("/admin/questions");
  revalidatePath("/");
}

export async function setExamStatusAction(formData: FormData) {
  await requireRole([Role.ADMIN, Role.INSTRUCTOR]);

  const id = String(formData.get("examId") ?? "");
  const status = formData.get("status") === "PUBLISHED" ? ExamStatus.PUBLISHED : ExamStatus.DRAFT;

  const exam = await prisma.exam.update({ where: { id }, data: { status } });
  revalidatePath("/admin");
  revalidatePath(`/admin/exams/${exam.id}`);
  revalidatePath("/admin/questions");
  revalidatePath("/");
}

export async function deleteExamAction(formData: FormData) {
  await requireRole([Role.ADMIN]);

  const id = String(formData.get("examId") ?? "");
  if (!id) throw new Error("Exam id is required");

  await prisma.exam.delete({ where: { id } });
  revalidatePath("/admin");
  revalidatePath("/admin/questions");
  revalidatePath("/");
  redirect("/admin");
}
