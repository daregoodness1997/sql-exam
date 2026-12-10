"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Terminal,
  X,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";

export type NavKey = "dashboard" | "studio" | "admin" | "bank";

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  studio: Terminal,
  admin: ShieldCheck,
  bank: BookOpen,
} as const;

type NavItem = { href: string; label: string; icon: NavKey };

function NavPill({
  href,
  label,
  icon,
  active,
}: NavItem & { active: boolean }) {
  const Icon = NAV_ICONS[icon];
  return (
    <Link
      href={href}
      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${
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

function MobileNavLink({
  href,
  label,
  icon,
  active,
  onNavigate,
}: NavItem & { active: boolean; onNavigate: () => void }) {
  const Icon = NAV_ICONS[icon];
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
        active
          ? "bg-slate-100 text-[#111827]"
          : "text-slate-600 hover:bg-slate-50 hover:text-[#111827]"
      }`}
    >
      <Icon className="h-4 w-4 text-indigo-600" />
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
  const [menuOpen, setMenuOpen] = useState(false);

  const roleChip =
    role === "ADMIN"
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : role === "INSTRUCTOR"
        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
        : "border-emerald-200 bg-emerald-50 text-emerald-700";

  const navItems: NavItem[] = [
    { href: "/", label: "Dashboard", icon: "dashboard" },
    { href: "/studio", label: "SQL Studio", icon: "studio" },
    ...(isStaff
      ? ([
          { href: "/admin", label: "Admin Console", icon: "admin" },
          { href: "/admin/bank", label: "Question Bank", icon: "bank" },
        ] as NavItem[])
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#111827] font-bold tracking-tight text-white shadow-xs">
            SF
          </span>
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="truncate text-lg font-bold tracking-tight text-[#111827]">
              SQLForge
            </span>
            <span className="hidden items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 xl:inline-flex">
              SQL Assessment Suite
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 rounded-full border border-slate-200/90 bg-slate-100/80 p-1 lg:flex">
          {navItems.map((item) => (
            <NavPill key={item.href} {...item} active={active === item.icon} />
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-xs font-medium text-emerald-700 xl:flex">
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

        {/* Mobile: role chip + hamburger */}
        <div className="flex items-center gap-2 lg:hidden">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${roleChip}`}
            title={name}
          >
            {roleLabel}
          </span>
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen ? (
        <nav className="border-t border-slate-200/80 bg-white/95 px-4 pb-4 pt-2 backdrop-blur-md sm:px-6 lg:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <MobileNavLink
                key={item.href}
                {...item}
                active={active === item.icon}
                onNavigate={() => setMenuOpen(false)}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-[#111827]">{name}</span>
              <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Prisma + Neon Postgres
              </span>
            </div>
            <SignOutButton />
          </div>
        </nav>
      ) : null}
    </header>
  );
}
