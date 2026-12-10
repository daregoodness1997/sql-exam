import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <Link href="/" className="flex items-center justify-center gap-3 self-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111827] font-bold tracking-tight text-white shadow-xs">
          SF
        </span>
        <span>
          <span className="block text-lg font-bold tracking-tight text-[#111827]">
            SQLForge
          </span>
          <span className="block text-[11px] font-medium text-slate-500">
            SQL Assessment Suite · Neon Postgres + Neon Auth
          </span>
        </span>
      </Link>
      {children}
    </div>
  );
}
