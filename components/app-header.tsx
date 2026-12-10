import Link from "next/link";
import {
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";

export type NavKey = "dashboard" | "studio" | "admin" | "bank";

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  studio: Terminal,
  admin: ShieldCheck,
  bank: BookOpen,
} as const;

function NavPill({
  href,
  label,
  icon,
  active,
}: {
  href: string;
  label: string;
  icon: NavKey;
  active: boolean;
}) {
  const Icon = NAV_ICONS[icon];
  return (
    <Link
      href={href}
      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all sm:text-sm ${
        active
          ? "bg-white text-[#111827] shadow-xs"
          : "text-slate-600 hover:text-[#111827]"
      }`}
    >
      <Icon className="h-3.5 w-3.5 text-indigo-600" />
      <span>{label}</span>
    </Link>
  );
}

export function AppHeader({
  name,
  role,
  roleLabel,
  isStaff,
  active,
}: {
  name: string;
  role: string;
  roleLabel: string;
  isStaff: boolean;
  active: NavKey;
}) {
  const roleChip =
    role === "ADMIN"
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : role === "INSTRUCTOR"
        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
        : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111827] font-bold tracking-tight text-white shadow-xs">
            SF
          </span>
          <span className="flex items-center gap-2.5">
            <span className="text-lg font-bold tracking-tight text-[#111827]">
              SQLForge
            </span>
            <span className="hidden items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 sm:inline-flex">
              SQL Assessment Suite
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-100/80 p-1">
          <NavPill
            href="/"
            label="Dashboard"
            icon="dashboard"
            active={active === "dashboard"}
          />
          <NavPill
            href="/studio"
            label="SQL Studio"
            icon="studio"
            active={active === "studio"}
          />
          {isStaff ? (
            <>
              <NavPill
                href="/admin"
                label="Admin Console"
                icon="admin"
                active={active === "admin"}
              />
              <NavPill
                href="/admin/bank"
                label="Question Bank"
                icon="bank"
                active={active === "bank"}
              />
            </>
          ) : null}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-xs font-medium text-emerald-700 lg:flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span>Prisma + Neon Postgres</span>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${roleChip}`}
            title={name}
          >
            {roleLabel}
          </span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
