import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { canManageRoles, requireRole, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { createExamAction, setExamStatusAction, updateRoleAction } from "./actions";

export const dynamic = "force-dynamic";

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
    <main className="page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">SF</span>
          <div>
            <h1>Admin console</h1>
            <p>{roleLabel(profile.role)} access · Prisma + Neon Postgres</p>
          </div>
        </div>
        <div className="topbar-actions">
          <span className={profile.role === "ADMIN" ? "chip admin" : "chip instructor"}>
            {roleLabel(profile.role)}
          </span>
          <Link className="button small" href="/admin/questions">Manage questions</Link>
          <Link className="button small" href="/admin/bank">Question bank</Link>
          <Link className="button small" href="/">Dashboard</Link>
          <Link className="button small" href="/studio">SQL Studio</Link>
          <SignOutButton />
        </div>
      </header>

      <div className="grid two">
        <section className="panel">
          <div className="section-title" style={{ marginTop: 0 }}>
            <div>
              <h2>Create exam</h2>
              <p>New exams default to draft until published.</p>
            </div>
          </div>
          <form action={createExamAction} className="stack">
            <div className="field">
              <label htmlFor="title">Title</label>
              <input id="title" name="title" required placeholder="Midterm Exam: Core SQL" />
            </div>
            <div className="field">
              <label htmlFor="course">Course</label>
              <input id="course" name="course" required placeholder="CS-302 • Database Systems" />
            </div>
            <div className="field">
              <label htmlFor="code">Share code</label>
              <input id="code" name="code" required placeholder="SQL-MID-2027" className="mono" />
            </div>
            <div className="grid three">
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
            <button className="button primary" type="submit">Create exam</button>
          </form>
        </section>

        <section className="panel">
          <div className="section-title" style={{ marginTop: 0 }}>
            <div>
              <h2>Access model</h2>
              <p>Roles are stored in the app Profile table and enforced server-side.</p>
            </div>
          </div>
          <div className="stack">
            <div>
              <span className="chip admin">ADMIN</span>
              <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>
                Manage roles, exams and questions, view every submission.
              </p>
            </div>
            <div>
              <span className="chip instructor">INSTRUCTOR</span>
              <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>
                Create and publish exams and manage their questions. Cannot change user roles.
              </p>
            </div>
            <div>
              <span className="chip student">STUDENT</span>
              <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>
                See published exams and open the SQL practice studio.
              </p>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 11 }}>
              The first account to sign in becomes ADMIN. Set ADMIN_EMAILS to force the role for
              specific addresses.
            </p>
          </div>
        </section>
      </div>

      <div className="section-title">
        <div>
          <h2>Exams</h2>
          <p>{exams.length} total</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Title</th>
              <th>Course</th>
              <th>Status</th>
              <th>Questions</th>
              <th>Submissions</th>
              <th>Author</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {exams.map((exam) => (
              <tr key={exam.id}>
                <td className="mono">{exam.code}</td>
                <td>{exam.title}</td>
                <td className="muted">{exam.course}</td>
                <td>
                  <span className="chip">{exam.status === "PUBLISHED" ? "Published" : "Draft"}</span>
                </td>
                <td className="mono">
                  <Link className="table-link" href={`/admin/questions?examId=${exam.id}`}>
                    {exam._count.questions} edit
                  </Link>
                </td>
                <td className="mono">{exam._count.submissions}</td>
                <td className="muted">{exam.author?.name ?? "—"}</td>
                <td>
                  <div className="row-actions">
                    <Link className="button small" href={`/admin/exams/${exam.id}`}>
                      Edit
                    </Link>
                    <form action={setExamStatusAction} className="inline-form">
                      <input type="hidden" name="examId" value={exam.id} />
                      <input
                        type="hidden"
                        name="status"
                        value={exam.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"}
                      />
                      <button className="button small" type="submit">
                        {exam.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isAdmin ? (
        <>
          <div className="section-title">
            <div>
              <h2>Users & roles</h2>
              <p>Only ADMIN can change roles. The last admin cannot be demoted.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((user) => (
                  <tr key={user.id}>
                    <td>
                      {user.name}
                      {user.id === profile.id ? <span className="muted"> (you)</span> : null}
                    </td>
                    <td className="mono muted">{user.email}</td>
                    <td>
                      <span className="chip">{roleLabel(user.role)}</span>
                    </td>
                    <td className="mono muted">{user.createdAt.toISOString().slice(0, 10)}</td>
                    <td>
                      <form action={updateRoleAction} className="inline-form">
                        <input type="hidden" name="profileId" value={user.id} />
                        <select name="role" defaultValue={user.role}>
                          <option value="ADMIN">Admin</option>
                          <option value="INSTRUCTOR">Instructor</option>
                          <option value="STUDENT">Student</option>
                        </select>
                        <button className="button small" type="submit">Save</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </main>
  );
}
