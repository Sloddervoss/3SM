"use client";
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { apiFetch } from "@/lib/api";
import type { AdminUser } from "@/lib/types";
import { Plus, Trash2, ShieldCheck } from "lucide-react";

export default function UsersAdminPage() {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers]   = useState<AdminUser[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [success, setSuccess]   = useState("");

  async function load() {
    const data = await apiFetch<AdminUser[]>("/auth/users", {}, token!);
    setUsers(data);
  }
  useEffect(() => { if (token) load(); }, [token]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(""); setSuccess("");
    try {
      await apiFetch("/auth/users", { method: "POST", body: JSON.stringify({ username, password }) }, token!);
      setUsername(""); setPassword("");
      setSuccess(`Admin user "${username}" created.`);
      await load();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function remove(id: string, name: string) {
    if (!confirm(`Remove admin user "${name}"?`)) return;
    await apiFetch(`/auth/users/${id}`, { method: "DELETE" }, token!);
    await load();
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <span className="section-label">Management</span>
        <h2 className="font-display font-800 uppercase text-3xl mt-1">Admin Users</h2>
        <p className="text-[var(--text-secondary)] text-sm mt-2 font-body">
          All admin users have full access to the portal.
        </p>
      </div>

      {/* Create form */}
      <div className="card p-6">
        <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)] mb-5">
          Create New Admin
        </h3>
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Username</label>
              <input className="racing-input" value={username} onChange={e => setUsername(e.target.value)} required minLength={3} />
            </div>
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">Password</label>
              <input type="password" className="racing-input" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
            </div>
          </div>
          {error   && <div className="text-[var(--accent-red)] text-sm font-mono">{error}</div>}
          {success && <div className="text-green-400 text-sm font-mono">{success}</div>}
          <button type="submit" className="btn-primary flex items-center gap-2" disabled={loading}>
            <Plus size={14} />{loading ? "Creating…" : "Create Admin"}
          </button>
        </form>
      </div>

      {/* User list */}
      <div className="card overflow-hidden">
        <table className="racing-table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Status</th>
              <th className="hidden sm:table-cell">Created</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={13} className="text-[var(--accent-red)] shrink-0" />
                    <span className="font-display font-600 tracking-wide">{u.username}</span>
                    {u.id === currentUser?.id && (
                      <span className="font-display text-[9px] uppercase tracking-widest text-[var(--accent-red)] border border-[var(--accent-red)]/30 px-1.5 py-0.5 rounded-sm">You</span>
                    )}
                  </div>
                </td>
                <td>
                  <span className={`font-display text-[10px] uppercase tracking-widest ${u.is_active ? "text-green-400" : "text-[var(--text-tertiary)]"}`}>
                    {u.is_active ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="hidden sm:table-cell font-mono text-xs text-[var(--text-tertiary)]">
                  {new Date(u.created_at).toLocaleDateString()}
                </td>
                <td className="text-right">
                  {u.id !== currentUser?.id && (
                    <button className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-colors" onClick={() => remove(u.id, u.username)}>
                      <Trash2 size={13} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
