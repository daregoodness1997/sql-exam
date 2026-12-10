import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <Link href="/" className="brand" style={{ alignSelf: "center" }}>
        <span className="brand-mark">SF</span>
        <span>
          <h1 style={{ margin: 0, fontSize: 16 }}>SQLForge</h1>
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 11 }}>
            Neon Postgres · Neon Auth
          </p>
        </span>
      </Link>
      {children}
    </div>
  );
}
