import { apiFetch } from "@/lib/api";
import type { Driver } from "@/lib/types";
import { Users } from "lucide-react";

export default async function DriversPage() {
  const drivers: Driver[] = await apiFetch("/drivers").catch(() => []);

  return (
    <div className="pt-28 pb-24 px-6 max-w-7xl mx-auto page-enter">
      <div className="flex items-center gap-2 mb-3">
        <Users size={13} className="text-[var(--accent-red)]" />
        <span className="section-label">Team Roster</span>
      </div>
      <h1 className="font-display font-800 uppercase text-5xl md:text-6xl leading-none mb-12">
        Drivers
      </h1>

      {drivers.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-[var(--text-tertiary)] font-display uppercase text-sm tracking-widest">
            No drivers registered yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 stagger">
          {drivers.map(driver => (
            <DriverCard key={driver.id} driver={driver} />
          ))}
        </div>
      )}
    </div>
  );
}

function DriverCard({ driver }: { driver: Driver }) {
  const licenseColors: Record<number, string> = {
    1: "#e53e3e", 2: "#ed8936", 3: "#ecc94b", 4: "#48bb78", 5: "#63b3ed", 6: "#9f7aea",
  };
  const licenseColor = licenseColors[driver.current_license_level] ?? "#888";

  return (
    <div className="card overflow-hidden group cursor-pointer">
      {/* Top accent */}
      <div className="h-[2px] w-full bg-[var(--accent-red)] transition-all duration-300 group-hover:h-[3px]" />

      {/* Avatar */}
      <div className="p-6 pb-4">
        <div className="relative mb-4">
          {driver.profile_image_url ? (
            <img
              src={driver.profile_image_url}
              alt={driver.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-white/10 group-hover:border-[var(--accent-red)]/40 transition-colors"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[var(--bg-overlay)] border-2 border-white/8 flex items-center justify-center group-hover:border-[var(--accent-red)]/30 transition-colors">
              <span className="font-display font-900 text-2xl text-[var(--text-tertiary)]">
                {driver.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
              </span>
            </div>
          )}
          {/* License dot */}
          <div
            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[var(--bg-surface)] flex items-center justify-center"
            style={{ backgroundColor: licenseColor + "33", borderColor: licenseColor + "66" }}
          >
            <span className="font-mono text-[9px] font-600" style={{ color: licenseColor }}>
              {driver.safety_rating_display[0]}
            </span>
          </div>
        </div>

        <h3 className="font-display font-700 uppercase text-lg leading-tight tracking-wide">
          {driver.name}
        </h3>
        {driver.nationality && (
          <p className="text-[var(--text-tertiary)] text-xs font-body mt-0.5">{driver.nationality}</p>
        )}
      </div>

      {/* Stats */}
      <div className="px-6 pb-6 border-t border-white/5 pt-4 grid grid-cols-2 gap-3">
        <div>
          <div className="text-[10px] font-display uppercase tracking-widest text-[var(--text-tertiary)] mb-1">
            iRating
          </div>
          <span className="irating-chip text-sm">
            {driver.current_irating.toLocaleString()}
          </span>
        </div>
        <div>
          <div className="text-[10px] font-display uppercase tracking-widest text-[var(--text-tertiary)] mb-1">
            Safety
          </div>
          <span className="sr-chip text-sm">{driver.safety_rating_display}</span>
        </div>
      </div>
    </div>
  );
}
