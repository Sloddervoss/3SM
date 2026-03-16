"use client";
import { useState } from "react";
import type { Race, RaceResult, Season, Championship } from "@/lib/types";
import { ChevronDown, Zap, Star } from "lucide-react";
import { apiUrl } from "@/lib/api";
import clsx from "clsx";

type EnrichedRace = {
  race: Race;
  season?: Season;
  championship?: Championship;
};

export default function ResultsClient({ races }: { races: EnrichedRace[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [resultsCache, setResultsCache] = useState<Record<string, RaceResult[]>>({});

  async function toggle(raceId: string) {
    if (expanded === raceId) { setExpanded(null); return; }
    setExpanded(raceId);
    if (!resultsCache[raceId]) {
      try {
        const res = await fetch(apiUrl(`/races/${raceId}/results`));
        const data: RaceResult[] = await res.json();
        setResultsCache(prev => ({ ...prev, [raceId]: data }));
      } catch {
        setResultsCache(prev => ({ ...prev, [raceId]: [] }));
      }
    }
  }

  return (
    <div className="space-y-2 stagger">
      {races.map(({ race, season, championship }) => {
        const isOpen = expanded === race.id;
        const results = resultsCache[race.id];
        const date = race.race_date ? new Date(race.race_date) : null;

        return (
          <div key={race.id} className="card overflow-hidden">
            {/* Header row */}
            <button
              className="w-full flex items-center gap-4 p-5 text-left transition-colors hover:bg-white/[0.02]"
              onClick={() => toggle(race.id)}
            >
              <span className="racing-number text-2xl w-10 shrink-0">R{race.round_number}</span>

              <div className="flex-1 min-w-0">
                <h3 className="font-display font-700 uppercase text-base tracking-wide truncate">
                  {race.track_name ?? "Track TBC"}
                </h3>
                <p className="text-[var(--text-tertiary)] text-xs mt-0.5">
                  {championship?.name} · {season?.name}
                  {date && <> · {date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</>}
                </p>
              </div>

              <ChevronDown
                size={16}
                className={clsx(
                  "shrink-0 text-[var(--text-tertiary)] transition-transform duration-200",
                  isOpen && "rotate-180"
                )}
              />
            </button>

            {/* Results table */}
            {isOpen && (
              <div className="border-t border-white/5">
                {!results ? (
                  <div className="p-8 text-center">
                    <div className="inline-block w-5 h-5 border-2 border-[var(--accent-red)] border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : results.length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] font-display text-xs uppercase tracking-widest">
                    No results found
                  </div>
                ) : (
                  <table className="racing-table">
                    <thead>
                      <tr>
                        <th>Pos</th>
                        <th>Driver</th>
                        <th className="text-right">Pts</th>
                        <th className="hidden sm:table-cell text-right">Laps Led</th>
                        <th className="hidden sm:table-cell text-right">Inc.</th>
                        <th className="hidden md:table-cell text-right">iRating</th>
                        <th className="hidden md:table-cell text-right">SR</th>
                        <th className="hidden lg:table-cell">Flags</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r, i) => {
                        const posClass = r.finish_position === 1 ? "pos-1" : r.finish_position === 2 ? "pos-2" : r.finish_position === 3 ? "pos-3" : "pos-n";
                        return (
                          <tr key={r.id}>
                            <td><span className={`pos-badge ${posClass}`}>{r.finish_position}</span></td>
                            <td className="font-display font-600 tracking-wide">{r.driver_name}</td>
                            <td className="text-right font-display font-700">{r.calculated_points}</td>
                            <td className="hidden sm:table-cell text-right font-mono text-sm text-[var(--text-secondary)]">{r.laps_led}</td>
                            <td className="hidden sm:table-cell text-right font-mono text-sm text-[var(--text-secondary)]">{r.incidents}</td>
                            <td className="hidden md:table-cell text-right">
                              {r.new_irating && <span className="irating-chip">{r.new_irating.toLocaleString()}</span>}
                            </td>
                            <td className="hidden md:table-cell text-right">
                              {r.safety_rating_display && <span className="sr-chip">{r.safety_rating_display}</span>}
                            </td>
                            <td className="hidden lg:table-cell">
                              <div className="flex gap-2">
                                {r.has_fastest_lap   && <span className="badge-fl flex items-center gap-1"><Zap size={9} />FL</span>}
                                {r.has_pole_position && <span className="badge-pp flex items-center gap-1"><Star size={9} />PP</span>}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
