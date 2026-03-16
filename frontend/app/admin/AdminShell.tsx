"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthContext";
import {
  Trophy, CalendarDays, Users, UploadCloud,
  BarChart2, UserCog, LogOut, ChevronRight,
} from "lucide-react";
import clsx from "clsx";

const NAV = [
  { href: "/admin",               label: "Dashboard",       icon: BarChart2    },
  { href: "/admin/championships", label: "Championships",   icon: Trophy       },
  { href: "/admin/seasons",       label: "Seasons",         icon: CalendarDays },
  { href: "/admin/drivers",       label: "Drivers",         icon: Users        },
  { href: "/admin/races",         label: "Races",           icon: CalendarDays },
  { href: "/admin/upload",        label: "Upload Results",  icon: UploadCloud  },
  { href: "/admin/users",         label: "Admin Users",     icon: UserCog      },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, logout, token } = useAuth();
  const pathname = usePathname();

  if (!token && pathname !== "/admin/login") return null;
  if (pathname === "/admin/login") return <>{children}</>;

  return (
    <div className="flex min-h-screen pt-16">
      {/* Sidebar */}
      <aside className="fixed left-0 top-16 bottom-0 w-56 bg-[#0d0d0d] border-r border-white/5 flex flex-col z-40">
        {/* Brand */}
        <div className="px-5 py-4 border-b border-white/5">
          <span className="font-display text-[10px] font-600 tracking-[0.2em] uppercase text-[var(--accent-red)]">
            Admin Portal
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "flex items-center gap-3 px-5 py-2.5 text-[13px] font-display font-600 uppercase tracking-[0.06em] transition-all duration-150 relative",
                  active
                    ? "text-white bg-[var(--accent-red)]/10"
                    : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-white/[0.02]"
                )}
              >
                {active && (
                  <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-[var(--accent-red)]" />
                )}
                <Icon size={14} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        <div className="border-t border-white/5 p-4 flex items-center justify-between">
          <div>
            <div className="font-display text-[11px] font-600 tracking-wide text-white">{user?.username}</div>
            <div className="font-body text-[10px] text-[var(--text-tertiary)] mt-0.5">Administrator</div>
          </div>
          <button
            onClick={logout}
            className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors"
            title="Logout"
          >
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="ml-56 flex-1 min-w-0">
        {/* Breadcrumb */}
        <div className="px-8 py-4 border-b border-white/5 flex items-center gap-2 text-[11px] font-display uppercase tracking-widest text-[var(--text-tertiary)]">
          <span>3SM</span>
          <ChevronRight size={10} />
          <span className="text-white">
            {NAV.find(n => n.href === pathname || (n.href !== "/admin" && pathname.startsWith(n.href)))?.label ?? "Admin"}
          </span>
        </div>
        <div className="p-8">{children}</div>
      </div>
    </div>
  );
}
