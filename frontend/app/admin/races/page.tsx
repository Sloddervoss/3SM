"use client";
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { apiFetch } from "@/lib/api";
import type { Race, Season, Championship } from "@/lib/types";
import { Plus, Pencil, Trash2, CheckCircle2 } from "lucide-react";

export default function RacesAdminPage() {
  const { token } = useAuth();
  const [races, setRaces]             = useState<Race[]>([]);
  const [seasons, setSeasons]         = useState<Season[]>([]);
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [editing, setEditing]         = useState<Partial<Race> | null>(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");
  const [filterSeason, setFilterSeason] = useState<string>("all");

  async function load() {
    const [r, s, c] = await Promise.all([
      apiFetch<Race[]>("/races"),
      apiFetch<Season[]>("/seasons"),
      apiFetch<Championship[]>("/championships"),
    ]);
    setRaces(r); setSeasons(s); setChampionships(c);
    if (!editing?.season_id && s.length) setEditing(p => p ? { ...p, season_id: s[0].id } : p);
  }
  useEffect(() => { load(); }, []);

  const filtered = filterSeason === "all" ? races : races.filter(r => r.season_id === filterSeason);

  async function save() {
    if (!editing) return;
    setLoading(true); setError("");
    try {
      if (editing.id) {
        await apiFetch(`/races/${editing.id}`, { method: "PATCH", body: JSON.stringify(editing) }, token!);
      } else {
        await apiFetch("/races", { method: "POST", body: JSON.stringify(editing) }, token!);
      }
      await load(); setEditing(null);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this race and all its results?")) return;
    await apiFetch(`/races/${id}`, { method: "DELETE" }, token!);
    await load();
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="section-label">Management</span>
          <h2 className="font-display font-800 uppercase text-3xl mt-1">Races</h2>
        </div>
        <button
          className="btn-primary flex items-center gap-2"
          onClick={() => setEditing({ season_id: seasons[0]?.id, round_number: races.length + 1, is_completed: false })}
        >
          <Plus size={14} />Add Race
        </button>
      </div>

      {editing && (
        <div className="card p-6 space-y-4">
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)]">
            {editing.id ? "Edit Race" : "New Race"}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Season</label>
              <select className="racing-input" value={editing.season_id ?? ""} onChange={e => setEditing(p => ({ ...p!, season_id: e.target.value }))}>
                {seasons.map(s => {
                  const c = championships.find(c => c.id === s.championship_id);
                  return <option key={s.id} value={s.id}>{c?.name} — {s.name}</option>;
                })}
              </select>
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Round Number</label>
              <input type="number" min={1} className="racing-input" value={editing.round_number ?? ""} onChange={e => setEditing(p => ({ ...p!, round_number: Number(e.target.value) }))} />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Track Name</label>
              <input className="racing-input" value={editing.track_name ?? ""} onChange={e => setEditing(p => ({ ...p!, track_name: e.target.value }))} placeholder="Spa-Francorchamps" />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Race Date (UTC)</label>
              <input type="datetime-local" className="racing-input" value={editing.race_date ? editing.race_date.slice(0, 16) : ""} onChange={e => setEditing(p => ({ ...p!, race_date: e.target.value ? new Date(e.target.value).toISOString() : undefined }))} />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Status</label>
              <select className="racing-input" value={editing.is_completed ? "1" : "0"} onChange={e => setEditing(p => ({ ...p!, is_completed: e.target.value === "1" }))}>
                <option value="0">Upcoming</option>
                <option value="1">Completed</option>
              </select>
            </div>
          </div>
          {error && <div className="text-[var(--accent-red)] text-sm font-mono">{error}</div>}
          <div className="flex gap-3">
            <button className="btn-primary" onClick={save} disabled={loading}>{loading ? "Saving…" : "Save"}</button>
            <button className="btn-ghost" onClick={() => { setEditing(null); setError(""); }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Season filter */}
      <div className="flex items-center gap-3">
        <span className="font-display text-[11px] uppercase tracking-widest text-[var(--text-tertiary)]">Filter:</span>
        <select className="racing-input w-auto" value={filterSeason} onChange={e => setFilterSeason(e.target.value)}>
          <option value="all">All Seasons</option>
          {seasons.map(s => {
            const c = championships.find(c => c.id === s.championship_id);
            return <option key={s.id} value={s.id}>{c?.name} — {s.name}</option>;
          })}
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-tertiary)] font-display text-xs uppercase tracking-widest">No races found</div>
        ) : (
          <table className="racing-table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>Rnd</th>
                <th>Track</th>
                <th className="hidden sm:table-cell">Season</th>
                <th className="hidden md:table-cell">Date</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.sort((a, b) => a.round_number - b.round_number).map(race => {
                const season = seasons.find(s => s.id === race.season_id);
                const champ  = season ? championships.find(c => c.id === season.championship_id) : null;
                return (
                  <tr key={race.id}>
                    <td className="racing-number text-xl">{race.round_number}</td>
                    <td className="font-display font-600 tracking-wide">{race.track_name ?? "TBC"}</td>
                    <td className="hidden sm:table-cell text-[var(--text-tertiary)] text-xs">
                      {champ?.name} — {season?.name}
                    </td>
                    <td className="hidden md:table-cell font-mono text-xs text-[var(--text-secondary)]">
                      {race.race_date ? new Date(race.race_date).toLocaleDateString() : "—"}
                    </td>
                    <td>
                      {race.is_completed
                        ? <span className="flex items-center gap-1 text-green-400 font-display text-[10px] uppercase tracking-wider"><CheckCircle2 size={10} />Done</span>
                        : <span className="flex items-center gap-1 text-[var(--accent-red)] font-display text-[10px] uppercase tracking-wider"><div className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />Upcoming</span>
                      }
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="p-1.5 text-[var(--text-tertiary)] hover:text-white transition-colors" onClick={() => setEditing(race)}><Pencil size={13} /></button>
                        <button className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors" onClick={() => remove(race.id)}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
