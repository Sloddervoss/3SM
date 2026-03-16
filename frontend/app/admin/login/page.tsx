"use client";
import { useState } from "react";
import { useAuth } from "../AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#0a0a0a]">
      {/* Background grid */}
      <div className="fixed inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-96 h-48 bg-[var(--accent-red)] opacity-[0.06] blur-[80px] pointer-events-none" />

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <svg width="36" height="28" viewBox="0 0 28 22" fill="none" className="mb-4">
            <rect x="0" y="0"  width="28" height="5"  fill="#e8001c" />
            <rect x="0" y="8"  width="28" height="5"  fill="#e8001c" />
            <rect x="0" y="16" width="28" height="5"  fill="#e8001c" />
          </svg>
          <h1 className="font-display font-800 text-xl uppercase tracking-[0.15em]">3SM Admin</h1>
          <p className="text-[var(--text-tertiary)] text-sm mt-1 font-body">Portal Access</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-8 space-y-5">
          <div>
            <label className="block font-display text-[11px] uppercase tracking-[0.15em] text-[var(--text-tertiary)] mb-2">
              Username
            </label>
            <input
              className="racing-input"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label className="block font-display text-[11px] uppercase tracking-[0.15em] text-[var(--text-tertiary)] mb-2">
              Password
            </label>
            <input
              type="password"
              className="racing-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="bg-[var(--accent-red)]/10 border border-[var(--accent-red)]/30 rounded px-4 py-3 text-[var(--accent-red)] text-sm font-body">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Authenticating…
              </span>
            ) : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
