import { getSessionProfile, canManageRoles } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLES = new Set(Object.values(Role));

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const current = await getSessionProfile();
  if (!current) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageRoles(current.profile.role)) {
    return Response.json({ error: "Forbidden: admin role required" }, { status: 403 });
  }

  const { id } = await params;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const role = (payload as { role?: string }).role;
  if (!role || !ROLES.has(role as Role)) {
    return Response.json({ error: "role must be ADMIN, INSTRUCTOR or STUDENT" }, { status: 400 });
  }

  const target = await prisma.profile.findUnique({ where: { id } });
  if (!target) {
    return Response.json({ error: "Profile not found" }, { status: 404 });
  }

  if (target.role === Role.ADMIN && role !== Role.ADMIN) {
    const admins = await prisma.profile.count({ where: { role: Role.ADMIN } });
    if (admins <= 1) {
      return Response.json({ error: "Cannot demote the last admin" }, { status: 400 });
    }
  }

  const profile = await prisma.profile.update({
    where: { id },
    data: { role: role as Role },
  });

  return Response.json({ profile });
}
