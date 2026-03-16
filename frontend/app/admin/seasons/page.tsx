"use client";
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { apiFetch } from "@/lib/api";
import type { Season, Championship, ScoringPosition, ScoringBonus } from "@/lib/types";
import { Plus, Pencil, Trash2, Zap, Star } from "lucide-react";

const DEFAULT_POSITIONS: ScoringPosition[] = [
  { finish_position: 1, points: 25 }, { finish_position: 2, points: 18 },
  { finish_position: 3, points: 15 }, { finish_position: 4, points: 12 },
  { finish_position: 5, points: 10 }, { finish_position: 6, points: 8 },
  { finish_position: 7, points: 6  }, { finish_position: 8, points: 4 },
  { finish_position: 9, points: 2  }, { finish_position: 10, points: 1 },
];

const DEFAULT_BONUSES: ScoringBonus[] = [
  { bonus_type: "fastest_lap", points: 1 },
  { bonus_type: "pole_position", points: 1 },
];

export default function SeasonsAdminPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<Season[]>([]);
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [editing, setEditing] = useState<Partial<Season> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const [s, c] = await Promise.all([apiFetch<Season[]>("/seasons"), apiFetch<Championship[]>("/championships")]);
    setItems(s); setChampionships(c);
  }
  useEffect(() => { load(); }, []);

  function startNew() {
    setEditing({ championship_id: championships[0]?.id ?? "", name: "", drop_weeks: 0, is_active: true, scoring_positions: DEFAULT_POSITIONS, scoring_bonuses: DEFAULT_BONUSES });
  }

  function updatePos(idx: number, pts: number) {
    setEditing(p => { if (!p) return p; const arr = [...(p.scoring_positions ?? [])]; arr[idx] = { ...arr[idx], points: pts }; return { ...p, scoring_positions: arr }; });
  }
  function addPos() {
    setEditing(p => { if (!p) return p; const positions = p.scoring_positions ?? []; const next = (positions[positions.length - 1]?.finish_position ?? 0) + 1; return { ...p, scoring_positions: [...positions, { finish_position: next, points: 0 }] }; });
  }
  function removePos(idx: number) {
    setEditing(p => { if (!p) return p; const arr = [...(p.scoring_positions ?? [])]; arr.splice(idx, 1); return { ...p, scoring_positions: arr }; });
  }
  function updateBonus(type: string, pts: number) {
    setEditing(p => { if (!p) return p; const bonuses = (p.scoring_bonuses ?? []).map(b => b.bonus_type === type ? { ...b, points: pts } : b); if (!bonuses.find(b => b.bonus_type === type)) bonuses.push({ bonus_type: type, points: pts }); return { ...p, scoring_bonuses: bonuses }; });
  }

  async function save() {
    if (!editing) return;
    setLoading(true); setError("");
    try {
      editing.id
        ? await apiFetch(`/seasons/${editing.id}`, { method: "PATCH", body: JSON.stringify(editing) }, token!)
        : await apiFetch("/seasons", { method: "POST", body: JSON.stringify(editing) }, token!);
      await load(); setEditing(null);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this season and all its race data?")) return;
    await apiFetch(`/seasons/${id}`, { method: "DELETE" }, token!);
    await load();
  }

  const flPts = editing?.scoring_bonuses?.find(b => b.bonus_type === "fastest_lap")?.points ?? 0;
  const ppPts = editing?.scoring_bonuses?.find(b => b.bonus_type === "pole_position")?.points ?? 0;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="section-label">Management</span>
          <h2 className="font-display font-800 uppercase text-3xl mt-1">Seasons</h2>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={startNew}><Plus size={14} />New Season</button>
      </div>

      {editing && (
        <div className="card p-6 space-y-6">
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)]">
            {editing.id ? "Edit Season" : "New Season"}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Championship</label>
              <select className="racing-input" value={editing.championship_id ?? ""} onChange={e => setEditing(p => ({ ...p!, championship_id: e.target.value }))}>
                {championships.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Season Name</label>
              <input className="racing-input" value={editing.name ?? ""} onChange={e => setEditing(p => ({ ...p!, name: e.target.value }))} placeholder="Season 1 — Spring 2025" />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Drop Weeks</label>
              <input type="number" min={0} className="racing-input" value={editing.drop_weeks ?? 0} onChange={e => setEditing(p => ({ ...p!, drop_weeks: Number(e.target.value) }))} />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Status</label>
              <select className="racing-input" value={editing.is_active ? "1" : "0"} onChange={e => setEditing(p => ({ ...p!, is_active: e.target.value === "1" }))}>
                <option value="1">Active</option><option value="0">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-[11px] uppercase tracking-[0.15em] text-[var(--text-tertiary)]">Points Per Position</span>
              <button className="btn-ghost text-xs py-1.5 px-3 flex items-center gap-1" onClick={addPos}><Plus size={11} />Add Row</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {(editing.scoring_positions ?? []).map((pos, i) => (
                <div key={i} className="flex items-center gap-1">
                  <div className="bg-[var(--bg-overlay)] border border-white/6 rounded px-2 py-1.5 text-xs font-display font-700 text-[var(--text-tertiary)] w-10 text-center shrink-0">
                    P{pos.finish_position}
                  </div>
                  <input type="number" min={0} className="racing-input text-sm py-1.5 text-center" value={pos.points} onChange={e => updatePos(i, Number(e.target.value))} />
                  <button onClick={() => removePos(i)} className="text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors p-0.5 shrink-0"><Trash2 size={11} /></button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="block font-display text-[11px] uppercase tracking-[0.15em] text-[var(--text-tertiary)] mb-3">Bonus Points</span>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-2 font-display text-[11px] uppercase tracking-[0.1em] text-[var(--text-tertiary)] mb-2">
                  <Zap size={11} className="text-[#a78bfa]" />Fastest Lap
                </label>
                <input type="number" min={0} className="racing-input" value={flPts} onChange={e => updateBonus("fastest_lap", Number(e.target.value))} />
              </div>
              <div>
                <label className="flex items-center gap-2 font-display text-[11px] uppercase tracking-[0.1em] text-[var(--text-tertiary)] mb-2">
                  <Star size={11} className="text-[var(--accent-gold)]" />Pole Position
                </label>
                <input type="number" min={0} className="racing-input" value={ppPts} onChange={e => updateBonus("pole_position", Number(e.target.value))} />
              </div>
            </div>
          </div>

          {error && <div className="text-[var(--accent-red)] text-sm font-mono">{error}</div>}
          <div className="flex gap-3">
            <button className="btn-primary" onClick={save} disabled={loading}>{loading ? "Saving…" : "Save Season"}</button>
            <button className="btn-ghost" onClick={() => { setEditing(null); setError(""); }}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-tertiary)] font-display text-xs uppercase tracking-widest">No seasons yet</div>
        ) : (
          <table className="racing-table">
            <thead>
              <tr>
                <th>Season</th><th>Championship</th>
                <th className="hidden sm:table-cell text-right">Drop</th>
                <th className="hidden md:table-cell text-right">Pos. Rules</th>
                <th>Status</th><th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(s => {
                const c = championships.find(c => c.id === s.championship_id);
                return (
                  <tr key={s.id}>
                    <td className="font-display font-600 tracking-wide">{s.name}</td>
                    <td className="text-[var(--text-secondary)] text-sm">{c?.name ?? "—"}</td>
                    <td className="hidden sm:table-cell text-right font-mono text-sm">{s.drop_weeks}</td>
                    <td className="hidden md:table-cell text-right font-mono text-sm">{s.scoring_positions.length}</td>
                    <td><span className={`font-display text-[10px] uppercase tracking-widest ${s.is_active ? "text-green-400" : "text-[var(--text-tertiary)]"}`}>{s.is_active ? "Active" : "Inactive"}</span></td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="p-1.5 text-[var(--text-tertiary)] hover:text-white transition-colors" onClick={() => setEditing(s)}><Pencil size={13} /></button>
                        <button className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors" onClick={() => remove(s.id)}><Trash2 size={13} /></button>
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
