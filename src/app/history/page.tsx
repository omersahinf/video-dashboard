"use client";

import { useEffect, useState } from "react";
import { fmtDate, statusClasses } from "@/lib/format";

export default function HistoryPage() {
  const [execs, setExecs] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/history")
      .then(async (r) => { if (!r.ok) throw new Error("history failed"); return r.json(); })
      .then((d) => setExecs(d.executions ?? []))
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">History</h1>
      <div className="mb-5 text-xs text-[var(--muted)]">Recent n8n executions across all workflows (14-day retention).</div>
      {error && <div className="mb-3 text-xs text-rose-300">{error}</div>}
      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-[10px] uppercase tracking-wide text-[var(--muted)]">
              <th className="px-3 py-2">Exec</th>
              <th className="px-3 py-2">Workflow</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Started</th>
              <th className="px-3 py-2">Duration</th>
            </tr>
          </thead>
          <tbody>
            {execs.map((e) => (
              <tr key={e.id} className="border-b border-[var(--border)]/50 hover:bg-white/5">
                <td className="px-3 py-2 text-[var(--muted)]">#{e.id}</td>
                <td className="px-3 py-2">{e.workflowName}</td>
                <td className="px-3 py-2"><span className={`badge ${statusClasses(e.status)}`}>{e.status}</span></td>
                <td className="px-3 py-2 text-xs text-[var(--muted)]">{fmtDate(e.startedAt)}</td>
                <td className="px-3 py-2 text-xs text-[var(--muted)]">
                  {e.stoppedAt ? `${((new Date(e.stoppedAt).getTime() - new Date(e.startedAt).getTime()) / 1000).toFixed(0)}s` : "…"}
                </td>
              </tr>
            ))}
            {!execs.length && !error && (
              <tr><td colSpan={5} className="px-3 py-8 text-center text-xs text-[var(--muted)]">Loading…</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
