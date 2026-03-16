import { Suspense } from "react";
import CountdownTimer from "@/components/racing/CountdownTimer";
import { apiFetch } from "@/lib/api";
import type { Race, Championship, Season } from "@/lib/types";
import { Flag, Zap, Trophy, Users } from "lucide-react";

async function getNextRace(): Promise<{ race: Race; season: Season; championship: Championship } | null> {
  try {
    const races: Race[] = await apiFetch("/races");
    const upcoming = races
      .filter(r => !r.is_completed && r.race_date)
      .sort((a, b) => new Date(a.race_date!).getTime() - new Date(b.race_date!).getTime());
    if (!upcoming.length) return null;

    const race = upcoming[0];
    const seasons: Season[] = await apiFetch("/seasons");
    const season = seasons.find(s => s.id === race.season_id);
    if (!season) return null;

    const championships: Championship[] = await apiFetch("/championships");
    const championship = championships.find(c => c.id === season.championship_id);
    if (!championship) return null;

    return { race, season, championship };
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const nextRaceData = await getNextRace();

  return (
    <div className="pt-16">
      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <section className="relative min-h-[92vh] flex flex-col items-center justify-center overflow-hidden">
        {/* Grid background */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        {/* Red glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[var(--accent-red)] opacity-[0.07] blur-[120px] pointer-events-none" />

        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto page-enter">
          {/* Eyebrow */}
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="h-[1px] w-16 bg-[var(--accent-red)]" />
            <span className="section-label">Official Team Portal</span>
            <div className="h-[1px] w-16 bg-[var(--accent-red)]" />
          </div>

          {/* Logo stripes */}
          <div className="flex justify-center gap-2 mb-8">
            {[0, 60, 120].map((delay) => (
              <div
                key={delay}
                className="w-4 h-20 bg-[var(--accent-red)]"
                style={{
                  animation: `fadeUp 0.6s ease ${delay}ms forwards`,
                  opacity: 0,
                  clipPath: "polygon(0 0, 100% 10%, 100% 100%, 0 90%)",
                }}
              />
            ))}
          </div>

          <h1
            className="font-display font-900 uppercase leading-none mb-4"
            style={{ fontSize: "clamp(3rem, 10vw, 8rem)", letterSpacing: "-0.01em" }}
          >
            3 Stripe
            <br />
            <span className="text-[var(--accent-red)]">Motorsport</span>
          </h1>

          <p className="font-body font-300 text-[var(--text-secondary)] text-lg max-w-xl mx-auto mb-12 tracking-wide">
            Precision data. Ruthless consistency. Championship mentality.
          </p>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <a href="/standings" className="btn-primary">View Standings</a>
            <a href="/drivers"   className="btn-ghost">Meet the Drivers</a>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40">
          <div className="w-[1px] h-12 bg-gradient-to-b from-transparent to-[var(--text-tertiary)]" />
          <span className="font-display text-[10px] tracking-[0.2em] uppercase text-[var(--text-tertiary)]">Scroll</span>
        </div>
      </section>

      {/* ── Next Race Countdown ─────────────────────────────────────────── */}
      {nextRaceData ? (
        <section className="border-t border-b border-white/5 bg-[var(--bg-surface)] py-16 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center gap-3 mb-10">
              <Flag size={14} className="text-[var(--accent-red)]" />
              <span className="section-label">Next Race</span>
            </div>

            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <div className="text-[var(--text-tertiary)] font-display text-sm tracking-[0.1em] uppercase mb-2">
                  Round {nextRaceData.race.round_number} — {nextRaceData.championship.name}
                </div>
                <h2 className="font-display font-800 uppercase text-4xl md:text-5xl leading-tight mb-1">
                  {nextRaceData.race.track_name ?? "TBC"}
                </h2>
                <p className="text-[var(--text-secondary)] font-body text-sm mt-3">
                  {nextRaceData.season.name}
                  {nextRaceData.race.race_date && (
                    <> &nbsp;·&nbsp; {new Date(nextRaceData.race.race_date).toLocaleDateString("en-GB", {
                      weekday: "long", day: "numeric", month: "long", year: "numeric",
                    })}</>
                  )}
                </p>
              </div>

              <Suspense fallback={<CountdownSkeleton />}>
                <CountdownTimer targetDate={nextRaceData.race.race_date!} />
              </Suspense>
            </div>
          </div>
        </section>
      ) : (
        <section className="border-t border-b border-white/5 bg-[var(--bg-surface)] py-16 px-6">
          <div className="max-w-5xl mx-auto text-center">
            <p className="text-[var(--text-tertiary)] font-display uppercase tracking-widest text-sm">
              No upcoming races scheduled
            </p>
          </div>
        </section>
      )}

      {/* ── Stats strip ─────────────────────────────────────────────────── */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 stagger">
          {[
            { icon: Trophy, label: "Championships",  value: "Active" },
            { icon: Flag,   label: "Races Tracked",  value: "Every round" },
            { icon: Zap,    label: "Live iRating",    value: "Auto-sync" },
            { icon: Users,  label: "Team Drivers",    value: "Full roster" },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="card p-6">
              <Icon size={16} className="text-[var(--accent-red)] mb-4" />
              <div className="font-display font-700 uppercase text-xl tracking-wide text-white">{value}</div>
              <div className="font-body text-xs text-[var(--text-tertiary)] mt-1 tracking-wide">{label}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function CountdownSkeleton() {
  return (
    <div className="grid grid-cols-4 gap-4">
      {["Days","Hours","Mins","Secs"].map(u => (
        <div key={u} className="text-center">
          <div className="h-16 bg-white/5 rounded animate-pulse mb-2" />
          <div className="h-3 w-8 bg-white/5 rounded animate-pulse mx-auto" />
        </div>
      ))}
    </div>
  );
}
