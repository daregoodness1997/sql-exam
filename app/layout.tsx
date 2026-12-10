import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SQLForge — SQL Assessment Portal",
  description: "Role-based SQL assessment portal on Neon Postgres and Neon Auth.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="grid-overlay" aria-hidden />
        {children}
      </body>
    </html>
  );
}
