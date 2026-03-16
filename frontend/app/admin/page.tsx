"use client";
import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { apiFetch } from "@/lib/api";
import type { Championship, Season, Driver, Race, UploadLog } from "@/lib/types";
import { Trophy, Users, CalendarDays, UploadCloud, CheckCircle2, XCircle, Clock } from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const { token } = useAuth();
  const [data, setData] = useState<{
    championships: Championship[];
    seasons: Season[];
    drivers: Driver[];
    races: Race[];
    logs: UploadLog[];
  } | null>(null);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiFetch<Championship[]>("/championships"),
      apiFetch<Season[]>("/seasons"),
      apiFetch<Driver[]>("/drivers"),
      apiFetch<Race[]>("/races"),
      apiFetch<UploadLog[]>("/upload", {}, token),
    ]).then(([championships, seasons, drivers, races, logs]) => {
      setData({ championships, seasons, drivers, races, logs });
    }).catch(console.error);
  }, [token]);

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-[var(--accent-red)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const completedRaces = data.races.filter(r => r.is_completed).length;
  const upcomingRaces  = data.races.filter(r => !r.is_completed).length;
  const lastUpload     = data.logs[0];

  const stats = [
    { label: "Championships",  value: data.championships.length,                    icon: Trophy,       href: "/admin/championships" },
    { label: "Active Seasons", value: data.seasons.filter(s => s.is_active).length, icon: CalendarDays, href: "/admin/seasons"       },
    { label: "Drivers",        value: data.drivers.length,                           icon: Users,        href: "/admin/drivers"       },
    { label: "Races Logged",   value: completedRaces,                                icon: UploadCloud,  href: "/admin/races"         },
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <span className="section-label">Overview</span>
        <h2 className="font-display font-800 uppercase text-3xl mt-2">Dashboard</h2>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="card p-5 group">
            <Icon size={14} className="text-[var(--accent-red)] mb-4 transition-transform group-hover:scale-110" />
            <div className="font-display font-900 text-3xl leading-none">{value}</div>
            <div className="font-display text-[11px] uppercase tracking-widest text-[var(--text-tertiary)] mt-2">{label}</div>
          </Link>
        ))}
      </div>

      {/* Quick actions + race status */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)] mb-5">
            Quick Actions
          </h3>
          <div className="space-y-2">
            {[
              { href: "/admin/upload",        label: "Upload Race Results", primary: true  },
              { href: "/admin/races",         label: "Manage Race Schedule"               },
              { href: "/admin/drivers",       label: "Add / Edit Drivers"                 },
              { href: "/admin/championships", label: "New Championship"                    },
            ].map(({ href, label, primary }) => (
              <Link
                key={href}
                href={href}
                className={`${primary ? "btn-primary" : "btn-ghost"} block text-center`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)] mb-5">
            Race Status
          </h3>
          <div className="space-y-3">
            {[
              { label: "Completed",      value: completedRaces   },
              { label: "Upcoming",       value: upcomingRaces    },
              { label: "Total Uploads",  value: data.logs.length },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <span className="text-[var(--text-secondary)] text-sm">{label}</span>
                <span className="font-display font-700 text-lg">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Last upload */}
      {lastUpload && (
        <div className="card p-6">
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)] mb-4">
            Last Upload
          </h3>
          <div className="flex items-start gap-4">
            {lastUpload.status === "success"
              ? <CheckCircle2 size={20} className="text-green-400 mt-0.5 shrink-0" />
              : lastUpload.status === "error"
              ? <XCircle     size={20} className="text-[var(--accent-red)] mt-0.5 shrink-0" />
              : <Clock       size={20} className="text-[var(--text-tertiary)] mt-0.5 shrink-0" />
            }
            <div>
              <div className="font-mono text-sm text-[var(--text-secondary)]">{lastUpload.filename}</div>
              <div className="text-[var(--text-tertiary)] text-xs mt-1">
                {new Date(lastUpload.created_at).toLocaleString()} · {lastUpload.results_written} results written
              </div>
              {lastUpload.error_message && (
                <div className="text-[var(--accent-red)] text-xs font-mono mt-2 bg-[var(--accent-red)]/8 px-3 py-2 rounded">
                  {lastUpload.error_message}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
