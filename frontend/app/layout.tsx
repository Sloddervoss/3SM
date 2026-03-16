import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "3 Stripe Motorsport",
  description: "Official team portal — iRacing league management",
  themeColor: "#0a0a0a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0a0a0a] text-[#f0f0f0] font-body antialiased">
        <Navbar />
        <main>{children}</main>
        <footer className="border-t border-white/5 mt-24 py-10 px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <LogoMark size={20} />
              <span className="font-display text-xs font-600 tracking-[0.15em] uppercase text-[var(--text-tertiary)]">
                3 Stripe Motorsport
              </span>
            </div>
            <span className="font-mono text-xs text-[var(--text-tertiary)]">
              iRacing League Portal v1.0
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}

function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="2"  y="5"  width="20" height="3" fill="#e8001c" />
      <rect x="2"  y="11" width="20" height="3" fill="#e8001c" />
      <rect x="2"  y="17" width="20" height="3" fill="#e8001c" />
    </svg>
  );
}
