"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import clsx from "clsx";

const NAV_LINKS = [
  { href: "/",           label: "Home" },
  { href: "/standings",  label: "Standings" },
  { href: "/results",    label: "Results" },
  { href: "/calendar",   label: "Calendar" },
  { href: "/drivers",    label: "Drivers" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a]/95 backdrop-blur-sm border-b border-white/5">
      {/* Red accent stripe at very top */}
      <div className="h-[2px] w-full bg-[var(--accent-red)]" />

      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <svg width="28" height="22" viewBox="0 0 28 22" fill="none">
            <rect x="0" y="0"  width="28" height="5" fill="#e8001c" className="transition-transform group-hover:translate-x-1 duration-200" />
            <rect x="0" y="8"  width="28" height="5" fill="#e8001c" className="transition-transform group-hover:translate-x-[6px] duration-200 delay-[30ms]" />
            <rect x="0" y="16" width="28" height="5" fill="#e8001c" className="transition-transform group-hover:translate-x-3 duration-200 delay-[60ms]" />
          </svg>
          <span className="font-display font-800 text-[15px] tracking-[0.12em] uppercase text-white">
            3SM
          </span>
          <span className="hidden sm:block font-display font-300 text-[13px] tracking-[0.08em] uppercase text-[var(--text-tertiary)] border-l border-white/10 pl-3">
            Motorsport
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map(({ href, label }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={clsx("nav-item", active && "active")}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Admin link + mobile toggle */}
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="hidden md:block font-display text-[11px] font-700 tracking-[0.15em] uppercase text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors duration-150 border border-white/8 px-3 py-1.5 rounded-sm hover:border-[var(--accent-red)]/30"
          >
            Admin
          </Link>
          <button
            className="md:hidden p-1 text-[var(--text-secondary)]"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {open && (
        <div className="md:hidden border-t border-white/5 bg-[#0d0d0d]">
          {[...NAV_LINKS, { href: "/admin", label: "Admin" }].map(({ href, label }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "block px-6 py-4 font-display text-[13px] font-600 tracking-[0.1em] uppercase border-b border-white/5 transition-colors",
                  active ? "text-white border-l-2 border-l-[var(--accent-red)] pl-5" : "text-[var(--text-secondary)]"
                )}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
