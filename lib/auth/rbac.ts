import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { auth } from "@/lib/auth/server";

export type SessionUser = {
  id: string;
  email?: string | null;
  name?: string | null;
};

export type AppProfile = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export async function ensureProfile(user: SessionUser) {
  const email = (user.email ?? `${user.id}@neon.local`).toLowerCase();
  const name = user.name?.trim() || email.split("@")[0] || "Student";

  const existing = await prisma.profile.findUnique({ where: { id: user.id } });
  if (existing) {
    if (existing.email !== email || existing.name !== name) {
      return prisma.profile.update({
        where: { id: user.id },
        data: { email, name },
      });
    }
    return existing;
  }

  const firstUser = (await prisma.profile.count()) === 0;
  const role = firstUser || adminEmails().includes(email) ? Role.ADMIN : Role.STUDENT;

  try {
    return await prisma.profile.create({
      data: { id: user.id, email, name, role },
    });
  } catch {
    const raced = await prisma.profile.findUnique({ where: { id: user.id } });
    if (raced) return raced;
    throw new Error("Unable to provision profile");
  }
}

export async function getSessionProfile() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return null;

  const profile = await ensureProfile(session.user);
  return { session, profile };
}

export async function requireProfile() {
  const current = await getSessionProfile();
  if (!current) redirect("/auth/sign-in");
  return current;
}

export async function requireRole(allowed: Role[]) {
  const current = await requireProfile();
  if (!allowed.includes(current.profile.role)) redirect("/");
  return current;
}

export function canManageRoles(role: Role) {
  return role === Role.ADMIN;
}

export function canManageExams(role: Role) {
  return role === Role.ADMIN || role === Role.INSTRUCTOR;
}

export function roleLabel(role: Role) {
  return role.charAt(0) + role.slice(1).toLowerCase();
}
