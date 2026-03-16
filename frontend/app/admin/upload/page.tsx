"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { useAuth } from "../AuthContext";
import { apiUrl, apiFetch } from "@/lib/api";
import type { Season, Championship, UploadLog } from "@/lib/types";
import { UploadCloud, CheckCircle2, XCircle, Clock } from "lucide-react";
import clsx from "clsx";

export default function UploadPage() {
  const { token } = useAuth();
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [seasonId, setSeasonId] = useState("");
  const [roundNumber, setRoundNumber] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [result, setResult] = useState<UploadLog | null>(null);
  const [logs, setLogs] = useState<UploadLog[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<Season[]>("/seasons"),
      apiFetch<Championship[]>("/championships"),
      apiFetch<UploadLog[]>("/upload", {}, token!),
    ]).then(([s, c, l]) => {
      setSeasons(s);
      setChampionships(c);
      if (s.length) setSeasonId(s[0].id);
      setLogs(l);
    }).catch(console.error);
  }, [token]);

  async function upload(file: File) {
    if (!seasonId) return;
    setStatus("uploading");
    const form = new FormData();
    form.append("file", file);
    form.append("season_id", seasonId);
    form.append("round_number", String(roundNumber));

    try {
      const res = await fetch(apiUrl("/upload"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data: UploadLog = await res.json();
      setResult(data);
      setStatus(data.status === "success" ? "success" : "error");
      setLogs(prev => [data, ...prev]);
    } catch {
      setStatus("error");
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  }, [seasonId, roundNumber, token]);

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <span className="section-label">Upload</span>
        <h2 className="font-display font-800 uppercase text-3xl mt-2">Race Results</h2>
        <p className="text-[var(--text-secondary)] text-sm mt-2 font-body">
          Upload an iRacing JSON export file. The system will extract ratings, calculate points and rebuild standings automatically.
        </p>
      </div>

      {/* Config */}
      <div className="card p-6 space-y-4">
        <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)]">Configuration</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">
              Season
            </label>
            <select
              className="racing-input"
              value={seasonId}
              onChange={e => setSeasonId(e.target.value)}
            >
              {seasons.map(s => {
                const c = championships.find(c => c.id === s.championship_id);
                return <option key={s.id} value={s.id}>{c?.name} — {s.name}</option>;
              })}
            </select>
          </div>
          <div>
            <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">
              Round Number
            </label>
            <input
              type="number"
              min={1}
              className="racing-input"
              value={roundNumber}
              onChange={e => setRoundNumber(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* Drop zone */}
      <div
        className={clsx("drop-zone p-12 text-center cursor-pointer transition-all", dragging && "drag-over")}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={e => e.target.files?.[0] && upload(e.target.files[0])}
        />

        {status === "uploading" ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-[var(--accent-red)] border-t-transparent rounded-full animate-spin" />
            <span className="font-display uppercase text-sm tracking-widest text-[var(--text-secondary)]">Processing…</span>
          </div>
        ) : status === "success" ? (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle2 size={32} className="text-green-400" />
            <span className="font-display uppercase text-sm tracking-widest text-green-400">Upload Successful</span>
            {result && (
              <p className="text-[var(--text-secondary)] text-sm">
                {result.results_written} driver results written · Standings rebuilt
              </p>
            )}
            <button className="btn-ghost mt-2 text-xs" onClick={() => setStatus("idle")}>Upload Another</button>
          </div>
        ) : status === "error" ? (
          <div className="flex flex-col items-center gap-3">
            <XCircle size={32} className="text-[var(--accent-red)]" />
            <span className="font-display uppercase text-sm tracking-widest text-[var(--accent-red)]">Upload Failed</span>
            {result?.error_message && (
              <p className="text-[var(--text-secondary)] text-sm font-mono">{result.error_message}</p>
            )}
            <button className="btn-ghost mt-2 text-xs" onClick={() => setStatus("idle")}>Try Again</button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <UploadCloud size={40} className={clsx("transition-colors", dragging ? "text-[var(--accent-red)]" : "text-[var(--text-tertiary)]")} />
            <div>
              <p className="font-display font-600 uppercase tracking-wide">
                {dragging ? "Release to upload" : "Drop iRacing JSON here"}
              </p>
              <p className="text-[var(--text-tertiary)] text-sm mt-1">or click to browse</p>
            </div>
            <p className="text-[var(--text-tertiary)] text-xs font-mono">.json files only · max 50MB</p>
          </div>
        )}
      </div>

      {/* Upload log */}
      {logs.length > 0 && (
        <div>
          <h3 className="font-display font-700 uppercase text-sm tracking-widest text-[var(--text-tertiary)] mb-4">
            Recent Uploads
          </h3>
          <div className="card overflow-hidden">
            <table className="racing-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Status</th>
                  <th className="text-right">Results</th>
                  <th className="text-right hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 20).map(log => (
                  <tr key={log.id}>
                    <td className="font-mono text-xs text-[var(--text-secondary)]">{log.filename ?? "—"}</td>
                    <td>
                      <StatusBadge status={log.status} />
                    </td>
                    <td className="text-right font-mono text-sm">{log.results_written}</td>
                    <td className="text-right text-xs text-[var(--text-tertiary)] hidden sm:table-cell">
                      {new Date(log.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "success") return (
    <span className="flex items-center gap-1.5 text-green-400 font-display text-[10px] uppercase tracking-wider">
      <CheckCircle2 size={10} />success
    </span>
  );
  if (status === "error") return (
    <span className="flex items-center gap-1.5 text-[var(--accent-red)] font-display text-[10px] uppercase tracking-wider">
      <XCircle size={10} />error
    </span>
  );
  return (
    <span className="flex items-center gap-1.5 text-[var(--text-tertiary)] font-display text-[10px] uppercase tracking-wider">
      <Clock size={10} />pending
    </span>
  );
}
