import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { canManageExams, requireProfile, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { ExamStatus } from "@/lib/generated/prisma/enums";

export const dynamic = "force-dynamic";

function roleClass(role: string) {
  return role === "ADMIN" ? "chip admin" : role === "INSTRUCTOR" ? "chip instructor" : "chip student";
}

export default async function DashboardPage() {
  const { profile } = await requireProfile();
  const isStaff = canManageExams(profile.role);

  const [exams, profileCount, submissions, mySubmissions] = await Promise.all([
    prisma.exam.findMany({
      where: isStaff ? undefined : { status: ExamStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { questions: true, submissions: true } } },
    }),
    prisma.profile.count(),
    prisma.submission.count(),
    prisma.submission.count({ where: { studentId: profile.id } }),
  ]);

  const totalQuestions = exams.reduce((sum, exam) => sum + exam._count.questions, 0);

  return (
    <main className="page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">SF</span>
          <div>
            <h1>SQLForge</h1>
            <p>SQL assessment portal · Neon Lakebase Postgres</p>
          </div>
        </div>
        <div className="topbar-actions">
          <span className={roleClass(profile.role)}>{roleLabel(profile.role)}</span>
          <span className="chip">{profile.name}</span>
          {isStaff ? <Link className="button small" href="/admin">Admin</Link> : null}
          <Link className="button small" href="/studio">SQL Studio</Link>
          <SignOutButton />
        </div>
      </header>

      <section className="grid four">
        <div className="stat">
          <p className="stat-label">Exams available</p>
          <p className="stat-value">{exams.length}</p>
        </div>
        <div className="stat">
          <p className="stat-label">Questions</p>
          <p className="stat-value">{totalQuestions}</p>
        </div>
        <div className="stat">
          <p className="stat-label">{isStaff ? "Profiles" : "Your submissions"}</p>
          <p className="stat-value">{isStaff ? profileCount : mySubmissions}</p>
        </div>
        <div className="stat">
          <p className="stat-label">{isStaff ? "All submissions" : "Role"}</p>
          <p className="stat-value" style={{ fontSize: 18 }}>
            {isStaff ? submissions : roleLabel(profile.role)}
          </p>
        </div>
      </section>

      <div className="section-title">
        <div>
          <h2>{isStaff ? "All exams" : "Published exams"}</h2>
          <p>
            {isStaff
              ? "Draft and published exams, backed by Prisma models on Neon."
              : "Assessments currently open to students."}
          </p>
        </div>
        <Link className="button primary" href="/studio">
          Open SQL Studio →
        </Link>
      </div>

      {exams.length === 0 ? (
        <div className="panel">
          <p className="muted" style={{ margin: 0 }}>
            No exams yet. An instructor can create one from the admin area.
          </p>
        </div>
      ) : (
        <section className="grid three">
          {exams.map((exam) => (
            <article className="exam-card" key={exam.id}>
              <div className="exam-meta">
                <span className="chip mono">{exam.code}</span>
                <span className="chip">{exam.status === "PUBLISHED" ? "Published" : "Draft"}</span>
              </div>
              <h3>{exam.title}</h3>
              <p>{exam.course}</p>
              <div className="exam-meta">
                <span className="chip">{exam._count.questions} questions</span>
                <span className="chip">{exam.durationMinutes > 0 ? `${exam.durationMinutes} min` : "Untimed"}</span>
                <span className="chip">Pass {exam.passPercentage}%</span>
              </div>
              <div className="exam-footer">
                <span className="muted mono" style={{ fontSize: 11 }}>
                  {exam._count.submissions} submissions
                </span>
                <Link className="button small" href={`/studio?exam=${exam.id}`}>
                  Practice
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}

      <div className="section-title">
        <div>
          <h2>Your identity</h2>
          <p>Provisioned automatically from the Neon Auth session.</p>
        </div>
      </div>
      <section className="panel">
        <div className="grid three">
          <div>
            <p className="stat-label">Name</p>
            <p className="mono" style={{ margin: "6px 0 0" }}>{profile.name}</p>
          </div>
          <div>
            <p className="stat-label">Email</p>
            <p className="mono" style={{ margin: "6px 0 0", wordBreak: "break-all" }}>{profile.email}</p>
          </div>
          <div>
            <p className="stat-label">Profile ID</p>
            <p className="mono" style={{ margin: "6px 0 0", wordBreak: "break-all", fontSize: 11 }}>{profile.id}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
