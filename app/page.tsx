import Link from "next/link";
import {
  Award,
  Code2,
  Database,
  FileCode2,
  Play,
  Sparkles,
  Users,
} from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { canManageExams, requireProfile, roleLabel } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { ExamStatus } from "@/lib/generated/prisma/enums";

export const dynamic = "force-dynamic";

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
  const publishedCount = exams.filter((exam) => exam.status === "PUBLISHED").length;

  return (
    <>
      <AppHeader
        name={profile.name}
        role={profile.role}
        roleLabel={roleLabel(profile.role)}
        isStaff={isStaff}
        active="dashboard"
      />

      <main className="page space-y-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="hero-badge">
              <Sparkles className="h-3 w-3" />
              <span>Auto-graded SQL sandbox · Prisma + Neon Postgres</span>
            </div>
            <h1 className="hero-title">
              SQL Assessment <span className="accent">Dashboard</span>
            </h1>
            <p className="hero-sub">
              {isStaff
                ? "Monitor exams, question coverage and live student submissions across every course."
                : "Pick a published exam and practice in the interactive SQL studio."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isStaff ? (
              <Link className="button" href="/admin/questions">
                <FileCode2 className="h-4 w-4 text-indigo-600" />
                <span>Manage Questions</span>
              </Link>
            ) : null}
            <Link className="button primary" href="/studio">
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Open SQL Studio</span>
            </Link>
          </div>
        </div>

        <section className="grid four">
          <div className="stat">
            <div className="stat-head">
              <p className="stat-label">{isStaff ? "Total Exams" : "Exams Available"}</p>
              <span className="stat-icon bg-indigo-50 text-indigo-600">
                <Database className="h-4 w-4" />
              </span>
            </div>
            <div className="stat-foot">
              <span className="text-3xl font-bold text-[#111827]">{exams.length}</span>
              <span className="chip good-chip">{publishedCount} Published</span>
            </div>
          </div>

          <div className="stat">
            <div className="stat-head">
              <p className="stat-label">Active Questions</p>
              <span className="stat-icon bg-emerald-50 text-emerald-600">
                <Code2 className="h-4 w-4" />
              </span>
            </div>
            <div className="stat-foot">
              <span className="text-3xl font-bold text-[#111827]">{totalQuestions}</span>
              <span className="chip instructor">SQL graded</span>
            </div>
          </div>

          <div className="stat">
            <div className="stat-head">
              <p className="stat-label">{isStaff ? "Submissions" : "Your Submissions"}</p>
              <span className="stat-icon bg-amber-50 text-amber-600">
                <Award className="h-4 w-4" />
              </span>
            </div>
            <div className="stat-foot">
              <span className="text-3xl font-bold text-[#111827]">
                {isStaff ? submissions : mySubmissions}
              </span>
              <span className="chip warn-chip">Auto-graded</span>
            </div>
          </div>

          <div className="stat">
            <div className="stat-head">
              <p className="stat-label">{isStaff ? "Registered Users" : "Your Role"}</p>
              <span className="stat-icon bg-sky-50 text-sky-600">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <div className="stat-foot">
              <span className="text-3xl font-bold text-[#111827]">
                {isStaff ? profileCount : roleLabel(profile.role)}
              </span>
              <span className="chip border-sky-200 bg-sky-50 text-sky-700">RBAC Enforced</span>
            </div>
          </div>
        </section>

        <div>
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
            <div className="studio-empty">
              No exams yet. An instructor can create one from the admin area.
            </div>
          ) : (
            <section className="grid three">
              {exams.map((exam) => (
                <article className="exam-card" key={exam.id}>
                  <div className="exam-meta">
                    <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700">
                      {exam.code}
                    </span>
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
                  </div>
                  <h3>{exam.title}</h3>
                  <p>{exam.course}</p>
                  <div className="exam-meta">
                    <span className="chip">{exam._count.questions} questions</span>
                    <span className="chip">
                      {exam.durationMinutes > 0 ? `${exam.durationMinutes} min` : "Untimed"}
                    </span>
                    <span className="chip">Pass {exam.passPercentage}%</span>
                  </div>
                  <div className="exam-footer">
                    <span className="font-mono text-[11px] text-slate-400">
                      {exam._count.submissions} submissions
                    </span>
                    <Link className="button small primary" href={`/studio?exam=${exam.id}`}>
                      Practice
                    </Link>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>

        <div>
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
                <p className="mt-1.5 font-mono text-sm text-[#111827]">{profile.name}</p>
              </div>
              <div>
                <p className="stat-label">Email</p>
                <p className="mt-1.5 break-all font-mono text-sm text-[#111827]">
                  {profile.email}
                </p>
              </div>
              <div>
                <p className="stat-label">Profile ID</p>
                <p className="mt-1.5 break-all font-mono text-[11px] text-slate-500">
                  {profile.id}
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
