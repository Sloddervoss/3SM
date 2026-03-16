import { apiFetch } from "@/lib/api";
import type { Championship, Season, StandingsEntry } from "@/lib/types";
import { Trophy } from "lucide-react";

async function getData() {
  const [championships, seasons]: [Championship[], Season[]] = await Promise.all([
    apiFetch("/championships"),
    apiFetch("/seasons"),
  ]);
  return { championships, seasons };
}

async function getStandings(seasonId: string): Promise<StandingsEntry[]> {
  return apiFetch(`/standings/${seasonId}`);
}

export default async function StandingsPage({
  searchParams,
}: {
  searchParams: { season?: string };
}) {
  const { championships, seasons } = await getData();

  const activeSeasons = seasons.filter(s => s.is_active);
  const selectedSeasonId = searchParams.season ?? activeSeasons[0]?.id;
  const selectedSeason = seasons.find(s => s.id === selectedSeasonId);
  const championship = selectedSeason
    ? championships.find(c => c.id === selectedSeason.championship_id)
    : null;

  const standings: StandingsEntry[] = selectedSeasonId
    ? await getStandings(selectedSeasonId).catch(() => [])
    : [];

  return (
    <div className="pt-28 pb-24 px-6 max-w-7xl mx-auto page-enter">
      {/* Header */}
      <div className="flex items-start justify-between mb-10 gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Trophy size={13} className="text-[var(--accent-red)]" />
            <span className="section-label">Championship Standings</span>
          </div>
          <h1 className="font-display font-800 uppercase text-5xl md:text-6xl leading-none">
            {championship?.name ?? "Standings"}
          </h1>
          {selectedSeason && (
            <p className="text-[var(--text-secondary)] mt-2 font-body text-sm">
              {selectedSeason.name}
              {selectedSeason.drop_weeks > 0 && (
                <span className="ml-3 text-[var(--text-tertiary)]">
                  · Drop {selectedSeason.drop_weeks} worst {selectedSeason.drop_weeks === 1 ? "round" : "rounds"}
                </span>
              )}
            </p>
          )}
        </div>

        {/* Season selector */}
        <form>
          <select
            name="season"
            defaultValue={selectedSeasonId}
            className="racing-input w-auto min-w-[220px]"
            onChange={e => {
              const url = new URL(window.location.href);
              url.searchParams.set("season", e.target.value);
              window.location.href = url.toString();
            }}
          >
            {seasons.map(s => (
              <option key={s.id} value={s.id}>
                {championships.find(c => c.id === s.championship_id)?.name} — {s.name}
              </option>
            ))}
          </select>
        </form>
      </div>

      {/* Table */}
      {standings.length === 0 ? (
        <EmptyState message="No standings data yet. Upload race results to populate the leaderboard." />
      ) : (
        <div className="card overflow-hidden">
          <table className="racing-table">
            <thead>
              <tr>
                <th style={{ width: 48 }}>Pos</th>
                <th>Driver</th>
                <th className="hidden sm:table-cell">Nat</th>
                <th className="text-right">Points</th>
                <th className="hidden md:table-cell text-right">Wins</th>
                <th className="hidden md:table-cell text-right">Podiums</th>
                <th className="hidden lg:table-cell text-right">FL</th>
                <th className="hidden lg:table-cell text-right">Races</th>
                <th className="hidden xl:table-cell text-right">iRating</th>
                <th className="hidden xl:table-cell text-right">SR</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((entry, idx) => (
                <StandingsRow key={entry.driver_id} entry={entry} idx={idx} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StandingsRow({ entry, idx }: { entry: StandingsEntry; idx: number }) {
  const pos = entry.position ?? idx + 1;
  const posClass = pos === 1 ? "pos-1" : pos === 2 ? "pos-2" : pos === 3 ? "pos-3" : "pos-n";

  return (
    <tr
      style={{ animationDelay: `${idx * 40}ms`, opacity: 0, animation: "fadeUp 0.4s ease forwards" }}
    >
      <td>
        <span className={`pos-badge ${posClass}`}>{pos}</span>
      </td>
      <td>
        <div className="flex items-center gap-3">
          {entry.driver_image ? (
            <img src={entry.driver_image} alt="" className="w-8 h-8 rounded-full object-cover border border-white/10" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[var(--bg-overlay)] border border-white/8 flex items-center justify-center text-[var(--text-tertiary)] font-display text-xs font-700">
              {entry.driver_name[0]}
            </div>
          )}
          <span className="font-display font-600 tracking-wide">{entry.driver_name}</span>
        </div>
      </td>
      <td className="hidden sm:table-cell text-[var(--text-tertiary)] text-xs">{entry.driver_nationality ?? "—"}</td>
      <td className="text-right">
        <span className="font-display font-800 text-xl">
          {entry.net_points}
        </span>
        {entry.dropped_points > 0 && (
          <span className="block text-[10px] text-[var(--text-tertiary)] font-mono">
            -{entry.dropped_points} dropped
          </span>
        )}
      </td>
      <td className="hidden md:table-cell text-right font-mono text-sm">{entry.wins}</td>
      <td className="hidden md:table-cell text-right font-mono text-sm">{entry.podiums}</td>
      <td className="hidden lg:table-cell text-right">
        {entry.fastest_laps > 0 && <span className="badge-fl">FL×{entry.fastest_laps}</span>}
      </td>
      <td className="hidden lg:table-cell text-right font-mono text-sm text-[var(--text-secondary)]">{entry.races_counted}</td>
      <td className="hidden xl:table-cell text-right">
        <span className="irating-chip">{entry.current_irating.toLocaleString()}</span>
      </td>
      <td className="hidden xl:table-cell text-right">
        <span className="sr-chip">{entry.safety_rating_display}</span>
      </td>
    </tr>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="card p-16 text-center">
      <div className="text-[var(--text-tertiary)] font-display uppercase text-sm tracking-widest">{message}</div>
    </div>
  );
}
