"use client";
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { apiFetch } from "@/lib/api";
import type { Driver } from "@/lib/types";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function DriversAdminPage() {
  const { token } = useAuth();
  const [items, setItems]     = useState<Driver[]>([]);
  const [editing, setEditing] = useState<Partial<Driver> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  async function load() {
    setItems(await apiFetch<Driver[]>("/drivers"));
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setLoading(true); setError("");
    try {
      if (editing.id) {
        await apiFetch(`/drivers/${editing.id}`, { method: "PATCH", body: JSON.stringify({ name: editing.name, nationality: editing.nationality, profile_image_url: editing.profile_image_url }) }, token!);
      } else {
        await apiFetch("/drivers", { method: "POST", body: JSON.stringify(editing) }, token!);
      }
      await load(); setEditing(null);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function remove(id: string) {
    if (!confirm("Remove this driver? Their race history will be deleted.")) return;
    await apiFetch(`/drivers/${id}`, { method: "DELETE" }, token!);
    await load();
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="section-label">Management</span>
          <h2 className="font-display font-800 uppercase text-3xl mt-1">Drivers</h2>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setEditing({})}>
          <Plus size={14} />Add Driver
        </button>
      </div>

      {editing && (
        <div className="card p-6 space-y-4">
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)]">
            {editing.id ? "Edit Driver" : "New Driver"}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Full Name</label>
              <input className="racing-input" value={editing.name ?? ""} onChange={e => setEditing(p => ({ ...p!, name: e.target.value }))} placeholder="Max Verstappen" />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Nationality</label>
              <input className="racing-input" value={editing.nationality ?? ""} onChange={e => setEditing(p => ({ ...p!, nationality: e.target.value }))} placeholder="Dutch" />
            </div>
            {!editing.id && (
              <div>
                <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">iRacing Customer ID</label>
                <input className="racing-input font-mono" value={editing.iracing_customer_id ?? ""} onChange={e => setEditing(p => ({ ...p!, iracing_customer_id: e.target.value }))} placeholder="123456" />
              </div>
            )}
            <div className={editing.id ? "col-span-2" : ""}>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Profile Image URL</label>
              <input className="racing-input" value={editing.profile_image_url ?? ""} onChange={e => setEditing(p => ({ ...p!, profile_image_url: e.target.value }))} placeholder="https://…" />
            </div>
          </div>
          {error && <div className="text-[var(--accent-red)] text-sm font-mono">{error}</div>}
          <div className="flex gap-3">
            <button className="btn-primary" onClick={save} disabled={loading}>{loading ? "Saving…" : "Save"}</button>
            <button className="btn-ghost" onClick={() => { setEditing(null); setError(""); }}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-tertiary)] font-display text-xs uppercase tracking-widest">No drivers registered</div>
        ) : (
          <table className="racing-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Nationality</th>
                <th className="hidden sm:table-cell">iRacing ID</th>
                <th className="hidden md:table-cell text-right">iRating</th>
                <th className="hidden md:table-cell text-right">SR</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(d => (
                <tr key={d.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {d.profile_image_url
                        ? <img src={d.profile_image_url} alt="" className="w-7 h-7 rounded-full object-cover border border-white/10" />
                        : <div className="w-7 h-7 rounded-full bg-[var(--bg-overlay)] border border-white/8 flex items-center justify-center font-display text-xs text-[var(--text-tertiary)]">{d.name[0]}</div>
                      }
                      <span className="font-display font-600 tracking-wide">{d.name}</span>
                    </div>
                  </td>
                  <td className="text-[var(--text-secondary)] text-sm">{d.nationality ?? "—"}</td>
                  <td className="hidden sm:table-cell font-mono text-xs text-[var(--text-tertiary)]">{d.iracing_customer_id}</td>
                  <td className="hidden md:table-cell text-right"><span className="irating-chip">{d.current_irating.toLocaleString()}</span></td>
                  <td className="hidden md:table-cell text-right"><span className="sr-chip">{d.safety_rating_display}</span></td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button className="p-1.5 text-[var(--text-tertiary)] hover:text-white transition-colors" onClick={() => setEditing(d)}><Pencil size={13} /></button>
                      <button className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors" onClick={() => remove(d.id)}><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
