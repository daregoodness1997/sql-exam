import Link from "next/link";
import { FileCode2, Play, Plus, Shield, Sparkles } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { canManageRoles, requireRole, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { createExamAction, setExamStatusAction, updateRoleAction } from "./actions";

export const dynamic = "force-dynamic";

const ROLE_CHIP: Record<string, string> = {
  ADMIN: "border-amber-200 bg-amber-50 text-amber-700",
  INSTRUCTOR: "border-indigo-200 bg-indigo-50 text-indigo-700",
  STUDENT: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export default async function AdminPage() {
  const { profile } = await requireRole([Role.ADMIN, Role.INSTRUCTOR]);
  const isAdmin = canManageRoles(profile.role);

  const [exams, profiles] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { name: true, email: true } },
        _count: { select: { questions: true, submissions: true } },
      },
    }),
    isAdmin ? prisma.profile.findMany({ orderBy: { createdAt: "asc" } }) : Promise.resolve([]),
  ]);

  return (
    <>
      <AppHeader
        name={profile.name}
        role={profile.role}
        roleLabel={roleLabel(profile.role)}
        isStaff
        active="admin"
      />

      <main className="page space-y-8">
        {/* Hero */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="hero-badge">
              <Sparkles className="h-3 w-3" />
              <span>Auto-graded SQL sandbox · Prisma + Neon Postgres</span>
            </div>
            <h1 className="hero-title">
              SQL Assessment <span className="accent">Admin Console</span>
            </h1>
            <p className="hero-sub">
              Create timed database exams, configure pass thresholds, manage server-side
              access roles, and monitor live student submissions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link className="button" href="/admin/questions">
              <FileCode2 className="h-4 w-4 text-indigo-600" />
              <span>Manage Questions</span>
            </Link>
            <Link className="button primary" href="/studio">
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Open SQL Studio</span>
            </Link>
          </div>
        </div>

        {/* Create exam + Access model */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="panel sm:p-7 lg:col-span-6">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-[#111827]">Create exam</h2>
              <p className="text-sm text-slate-500">
                New exams default to draft until published.
              </p>
            </div>
            <form action={createExamAction} className="stack">
              <div className="field">
                <label htmlFor="title">Title</label>
                <input id="title" name="title" required placeholder="Midterm Exam: Core SQL" />
              </div>
              <div className="field">
                <label htmlFor="course">Course</label>
                <input id="course" name="course" required placeholder="CS-302 · Database Systems" />
              </div>
              <div className="field">
                <label htmlFor="code">Share code</label>
                <input id="code" name="code" required placeholder="SQL-MID-2027" className="mono" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="field">
                  <label htmlFor="durationMinutes">Minutes</label>
                  <input id="durationMinutes" name="durationMinutes" type="number" min={0} defaultValue={45} />
                </div>
                <div className="field">
                  <label htmlFor="passPercentage">Pass %</label>
                  <input id="passPercentage" name="passPercentage" type="number" min={0} max={100} defaultValue={70} />
                </div>
                <div className="field">
                  <label htmlFor="status">Status</label>
                  <select id="status" name="status" defaultValue="DRAFT">
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                  </select>
                </div>
              </div>
              <div className="pt-2">
                <button
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111827] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600 active:scale-[0.99]"
                  type="submit"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create exam</span>
                </button>
              </div>
            </form>
          </section>

          <section className="panel flex flex-col justify-between sm:p-7 lg:col-span-6">
            <div>
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#111827]">Access model</h2>
                  <p className="text-sm text-slate-500">
                    Roles are stored in the app Profile table and enforced server-side.
                  </p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Shield className="h-4 w-4" />
                </span>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-amber-700">
                    ADMIN
                  </span>
                  <p className="mt-2 text-sm text-slate-600">
                    Manage roles, exams and questions, view every submission across all courses.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-indigo-700">
                    INSTRUCTOR
                  </span>
                  <p className="mt-2 text-sm text-slate-600">
                    Create and publish exams and manage their questions. Cannot change user roles.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-emerald-700">
                    STUDENT
                  </span>
                  <p className="mt-2 text-sm text-slate-600">
                    See published exams and open the interactive SQL practice studio.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 text-xs leading-relaxed text-slate-600">
              The first account to sign in becomes{" "}
              <strong className="font-semibold text-[#111827]">ADMIN</strong>. Set{" "}
              <code className="rounded border border-indigo-100 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                ADMIN_EMAILS
              </code>{" "}
              to force the role for specific institutional addresses.
            </div>
          </section>
        </div>

        {/* Exams table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="border-b border-slate-100 px-6 py-5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-[#111827]">Exams</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {exams.length} total
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Manage active assessments, question counts, and publication visibility.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 pl-6 pr-3">Code</th>
                  <th className="px-3 py-3.5">Title</th>
                  <th className="px-3 py-3.5">Course</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5">Questions</th>
                  <th className="px-3 py-3.5">Submissions</th>
                  <th className="px-3 py-3.5">Author</th>
                  <th className="py-3.5 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {exams.map((exam) => (
                  <tr key={exam.id} className="transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap py-4 pl-6 pr-3">
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-[#111827]">
                        {exam.code}
                      </span>
                    </td>
                    <td className="px-3 py-4 font-semibold text-[#111827]">
                      <div>{exam.title}</div>
                      <div className="text-xs font-normal text-slate-400">
                        {exam.durationMinutes > 0 ? `${exam.durationMinutes} mins` : "Untimed"} ·
                        Pass {exam.passPercentage}%
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-slate-600">{exam.course}</td>
                    <td className="whitespace-nowrap px-3 py-4">
                      {exam.status === "PUBLISHED" ? (
                        <span className="chip good-chip">
                          <span className="status-dot bg-emerald-500" />
                          Published
                        </span>
                      ) : (
                        <span className="chip">
                          <span className="status-dot bg-slate-400" />
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      <Link className="table-link" href={`/admin/questions?examId=${exam.id}`}>
                        <span>{exam._count.questions}</span>
                        <span>edit</span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 font-mono text-xs text-slate-600">
                      {exam._count.submissions}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-slate-500">
                      {exam.author?.name ?? "—"}
                    </td>
                    <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                          href={`/studio?exam=${exam.id}`}
                          title="Preview in SQL Studio"
                        >
                          Studio
                        </Link>
                        <Link
                          className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                          href={`/admin/exams/${exam.id}`}
                        >
                          Edit
                        </Link>
                        <form action={setExamStatusAction} className="inline-flex">
                          <input type="hidden" name="examId" value={exam.id} />
                          <input
                            type="hidden"
                            name="status"
                            value={exam.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"}
                          />
                          <button
                            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                              exam.status === "PUBLISHED"
                                ? "border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/70"
                                : "bg-[#111827] text-white hover:bg-slate-800"
                            }`}
                            type="submit"
                          >
                            {exam.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
                {exams.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                      No exams yet. Create the first one above.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        {/* Users & roles */}
        {isAdmin ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-6 py-5">
              <h2 className="text-lg font-bold text-[#111827]">Users &amp; roles</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Only ADMIN can change roles. The last admin cannot be demoted.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 pl-6 pr-3">Name</th>
                    <th className="px-3 py-3.5">Email</th>
                    <th className="px-3 py-3.5">Role</th>
                    <th className="px-3 py-3.5">Joined</th>
                    <th className="py-3.5 pl-3 pr-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {profiles.map((user) => (
                    <tr key={user.id} className="transition hover:bg-slate-50/80">
                      <td className="whitespace-nowrap py-4 pl-6 pr-3 font-semibold text-[#111827]">
                        {user.name}{" "}
                        {user.id === profile.id ? (
                          <span className="ml-1 text-xs font-normal text-slate-400">(you)</span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 font-mono text-xs text-slate-600">
                        {user.email}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ROLE_CHIP[user.role] ?? ROLE_CHIP.STUDENT}`}
                        >
                          {roleLabel(user.role)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 font-mono text-xs text-slate-500">
                        {user.createdAt.toISOString().slice(0, 10)}
                      </td>
                      <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right">
                        <form action={updateRoleAction} className="inline-flex items-center gap-2">
                          <input type="hidden" name="profileId" value={user.id} />
                          <select
                            name="role"
                            defaultValue={user.role}
                            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-[#111827] focus:border-indigo-500 focus:bg-white focus:outline-none"
                          >
                            <option value="ADMIN">Admin</option>
                            <option value="INSTRUCTOR">Instructor</option>
                            <option value="STUDENT">Student</option>
                          </select>
                          <button
                            className="cursor-pointer rounded-full bg-[#111827] px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-indigo-600"
                            type="submit"
                          >
                            Save
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </main>
    </>
  );
}
