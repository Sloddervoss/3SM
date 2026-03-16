import { apiFetch } from "@/lib/api";
import type { Race, RaceResult, Season, Championship } from "@/lib/types";
import { BarChart2 } from "lucide-react";
import ResultsClient from "./ResultsClient";

export default async function ResultsPage() {
  const [races, seasons, championships]: [Race[], Season[], Championship[]] = await Promise.all([
    apiFetch("/races").catch(() => []),
    apiFetch("/seasons").catch(() => []),
    apiFetch("/championships").catch(() => []),
  ]);

  const completed = races
    .filter(r => r.is_completed)
    .map(race => {
      const season = seasons.find(s => s.id === race.season_id);
      const championship = season ? championships.find(c => c.id === season.championship_id) : null;
      return { race, season, championship };
    })
    .sort((a, b) => {
      if (!a.race.race_date || !b.race.race_date) return 0;
      return new Date(b.race.race_date).getTime() - new Date(a.race.race_date).getTime();
    });

  return (
    <div className="pt-28 pb-24 px-6 max-w-5xl mx-auto page-enter">
      <div className="flex items-center gap-2 mb-3">
        <BarChart2 size={13} className="text-[var(--accent-red)]" />
        <span className="section-label">Race Archive</span>
      </div>
      <h1 className="font-display font-800 uppercase text-5xl md:text-6xl leading-none mb-12">
        Results
      </h1>

      {completed.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-[var(--text-tertiary)] font-display uppercase text-sm tracking-widest">
            No completed race results yet.
          </p>
        </div>
      ) : (
        <ResultsClient races={completed} />
      )}
    </div>
  );
}
