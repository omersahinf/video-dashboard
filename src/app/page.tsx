"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fmtDate, statusClasses, SOURCE_BADGE, SOURCE_NAME } from "@/lib/format";

type Project = {
  source: string; id: string; title: string; status: string; createdAt: string;
  outputType: string; thumbnailUrl?: string; finalVideoUrl?: string;
  workflowName?: string; executionId?: number;
};

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      const d = await res.json();
      setProjects(d.projects ?? []);
      setErrors(d.errors ?? []);
    } catch {
      setErrors(["Failed to load projects"]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  const filtered = useMemo(
    () => (filter === "all" ? projects : projects.filter((p) => p.source === filter)),
    [projects, filter]
  );

  return (
    <div className="p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Production Dashboard</h1>
          <div className="text-xs text-[var(--muted)]">Workflow outputs across all niches — click a run to inspect its timeline</div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn" onClick={load}>↻ Refresh</button>
          <button className="btn" onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/login"; }}>Sign out</button>
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        {["all", "real", "povguy", "pasttense"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`badge cursor-pointer border px-3 py-1 ${filter === f ? "border-[var(--accent)] bg-[var(--accent)]/20 text-white" : "border-[var(--border)] text-[var(--muted)] hover:text-white"}`}
          >
            {f === "all" ? "All" : SOURCE_NAME[f]}
          </button>
        ))}
        <span className="ml-auto self-center text-xs text-[var(--muted)]">{filtered.length} runs</span>
      </div>

      {errors.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          {errors.map((e, i) => <div key={i}>⚠ {e}</div>)}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-[var(--muted)]">Loading workflow outputs…</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <Link
              key={`${p.source}:${p.id}`}
              href={`/project/${p.source}/${p.id.split("/").map(encodeURIComponent).join("/")}`}
              className="panel group flex gap-3 p-3 transition hover:border-[var(--accent)]"
            >
              <div className="h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-black/40">
                {p.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.thumbnailUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : p.finalVideoUrl ? (
                  <video src={`${p.finalVideoUrl}#t=1`} preload="metadata" muted className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">no preview</div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold group-hover:text-[var(--accent-2)]">{p.title}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className={`badge ${SOURCE_BADGE[p.source] ?? ""}`}>{SOURCE_NAME[p.source] ?? p.source}</span>
                  <span className={`badge ${statusClasses(p.status)}`}>{p.status}</span>
                  <span className="badge bg-white/5 text-[var(--muted)]">{p.outputType}</span>
                </div>
                <div className="mt-2 text-[11px] text-[var(--muted)]">
                  {fmtDate(p.createdAt)}
                  {p.workflowName ? ` · ${p.workflowName}` : ""}
                  {p.executionId ? ` · exec ${p.executionId}` : ""}
                </div>
              </div>
            </Link>
          ))}
          {!filtered.length && <div className="col-span-full py-16 text-center text-sm text-[var(--muted)]">No runs found for this filter.</div>}
        </div>
      )}
    </div>
  );
}
