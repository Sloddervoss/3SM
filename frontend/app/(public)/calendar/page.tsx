import { apiFetch } from "@/lib/api";
import type { Race, Season, Championship } from "@/lib/types";
import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import clsx from "clsx";

export default async function CalendarPage() {
  const [races, seasons, championships]: [Race[], Season[], Championship[]] = await Promise.all([
    apiFetch("/races").catch(() => []),
    apiFetch("/seasons").catch(() => []),
    apiFetch("/championships").catch(() => []),
  ]);

  const enriched = races
    .map(race => {
      const season = seasons.find(s => s.id === race.season_id);
      const championship = season ? championships.find(c => c.id === season.championship_id) : null;
      return { race, season, championship };
    })
    .sort((a, b) => {
      if (!a.race.race_date) return 1;
      if (!b.race.race_date) return -1;
      return new Date(a.race.race_date).getTime() - new Date(b.race.race_date).getTime();
    });

  const upcoming  = enriched.filter(e => !e.race.is_completed);
  const completed = enriched.filter(e => e.race.is_completed);

  return (
    <div className="pt-28 pb-24 px-6 max-w-5xl mx-auto page-enter">
      <div className="flex items-center gap-2 mb-3">
        <CalendarDays size={13} className="text-[var(--accent-red)]" />
        <span className="section-label">Race Calendar</span>
      </div>
      <h1 className="font-display font-800 uppercase text-5xl md:text-6xl leading-none mb-12">
        Schedule
      </h1>

      {enriched.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-[var(--text-tertiary)] font-display uppercase text-sm tracking-widest">
            No races scheduled yet.
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {upcoming.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-6">
                <Clock size={12} className="text-[var(--accent-red)]" />
                <span className="font-display text-xs tracking-[0.2em] uppercase text-[var(--text-tertiary)]">Upcoming</span>
                <div className="flex-1 h-[1px] bg-white/5" />
              </div>
              <div className="space-y-3">
                {upcoming.map((e, i) => <RaceRow key={e.race.id} {...e} idx={i} />)}
              </div>
            </section>
          )}

          {completed.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-6">
                <CheckCircle2 size={12} className="text-[var(--text-tertiary)]" />
                <span className="font-display text-xs tracking-[0.2em] uppercase text-[var(--text-tertiary)]">Completed</span>
                <div className="flex-1 h-[1px] bg-white/5" />
              </div>
              <div className="space-y-3">
                {completed.map((e, i) => <RaceRow key={e.race.id} {...e} idx={i} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function RaceRow({
  race, season, championship, idx,
}: {
  race: Race; season?: Season; championship?: Championship; idx: number;
}) {
  const date = race.race_date ? new Date(race.race_date) : null;

  return (
    <div
      className={clsx(
        "card p-5 flex items-center gap-5",
        race.is_completed && "opacity-50",
      )}
      style={{ animationDelay: `${idx * 35}ms`, opacity: 0, animation: "fadeUp 0.4s ease forwards" }}
    >
      {/* Round number */}
      <div className="shrink-0 w-12 text-center">
        <span className="racing-number text-3xl">R{race.round_number}</span>
      </div>

      {/* Date block */}
      {date ? (
        <div className="shrink-0 w-14 text-center border-r border-white/6 pr-5">
          <div className="font-display font-800 text-xl leading-none">
            {date.getDate().toString().padStart(2, "0")}
          </div>
          <div className="font-display text-[10px] uppercase tracking-widest text-[var(--text-tertiary)] mt-0.5">
            {date.toLocaleString("en-GB", { month: "short" })}
          </div>
        </div>
      ) : (
        <div className="shrink-0 w-14 border-r border-white/6 pr-5">
          <div className="font-display text-[var(--text-tertiary)] text-xs uppercase tracking-widest">TBC</div>
        </div>
      )}

      {/* Track info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-display font-700 uppercase text-lg leading-tight truncate">
          {race.track_name ?? "Track TBC"}
        </h3>
        <p className="text-[var(--text-tertiary)] text-xs font-body mt-0.5">
          {championship?.name} · {season?.name}
          {date && <> · {date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} UTC</>}
        </p>
      </div>

      {/* Status */}
      <div className="shrink-0">
        {race.is_completed ? (
          <span className="flex items-center gap-1.5 text-[var(--text-tertiary)] font-display text-[11px] uppercase tracking-wider">
            <CheckCircle2 size={12} />
            Done
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-[var(--accent-red)] font-display text-[11px] uppercase tracking-wider">
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-red)] animate-pulse" />
            Upcoming
          </span>
        )}
      </div>
    </div>
  );
}
