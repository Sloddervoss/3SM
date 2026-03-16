"use client";
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { apiFetch } from "@/lib/api";
import type { Championship } from "@/lib/types";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function ChampionshipsPage() {
  const { token } = useAuth();
  const [items, setItems]       = useState<Championship[]>([]);
  const [editing, setEditing]   = useState<Partial<Championship> | null>(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  async function load() {
    const data = await apiFetch<Championship[]>("/championships");
    setItems(data);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setLoading(true); setError("");
    try {
      if (editing.id) {
        await apiFetch(`/championships/${editing.id}`, { method: "PATCH", body: JSON.stringify(editing) }, token!);
      } else {
        await apiFetch("/championships", { method: "POST", body: JSON.stringify(editing) }, token!);
      }
      await load();
      setEditing(null);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this championship and all its seasons/races?")) return;
    await apiFetch(`/championships/${id}`, { method: "DELETE" }, token!);
    await load();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="section-label">Management</span>
          <h2 className="font-display font-800 uppercase text-3xl mt-1">Championships</h2>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setEditing({ is_active: true, year: new Date().getFullYear() })}>
          <Plus size={14} />New
        </button>
      </div>

      {/* Form */}
      {editing && (
        <div className="card p-6 space-y-4 border-[var(--accent-red)]/20">
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)]">
            {editing.id ? "Edit Championship" : "New Championship"}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Name</label>
              <input className="racing-input" value={editing.name ?? ""} onChange={e => setEditing(p => ({ ...p!, name: e.target.value }))} placeholder="GT3 Championship 2025" />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Year</label>
              <input type="number" className="racing-input" value={editing.year ?? ""} onChange={e => setEditing(p => ({ ...p!, year: Number(e.target.value) }))} />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Status</label>
              <select className="racing-input" value={editing.is_active ? "1" : "0"} onChange={e => setEditing(p => ({ ...p!, is_active: e.target.value === "1" }))}>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Description</label>
              <textarea className="racing-input min-h-[80px] resize-none" value={editing.description ?? ""} onChange={e => setEditing(p => ({ ...p!, description: e.target.value }))} />
            </div>
          </div>
          {error && <div className="text-[var(--accent-red)] text-sm font-mono">{error}</div>}
          <div className="flex gap-3">
            <button className="btn-primary" onClick={save} disabled={loading}>{loading ? "Saving…" : "Save"}</button>
            <button className="btn-ghost" onClick={() => { setEditing(null); setError(""); }}>Cancel</button>
          </div>
        </div>
      )}

      {/* List */}
      <div className="card overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-tertiary)] font-display text-xs uppercase tracking-widest">
            No championships yet
          </div>
        ) : (
          <table className="racing-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Year</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td className="font-display font-600 tracking-wide">{item.name}</td>
                  <td className="font-mono text-sm">{item.year}</td>
                  <td>
                    <span className={`font-display text-[10px] uppercase tracking-widest ${item.is_active ? "text-green-400" : "text-[var(--text-tertiary)]"}`}>
                      {item.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button className="p-1.5 text-[var(--text-tertiary)] hover:text-white transition-colors" onClick={() => setEditing(item)}><Pencil size={13} /></button>
                      <button className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors" onClick={() => remove(item.id)}><Trash2 size={13} /></button>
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
