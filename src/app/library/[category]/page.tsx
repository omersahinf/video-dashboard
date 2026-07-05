"use client";

import { use, useEffect, useState } from "react";
import { fmtDate } from "@/lib/format";

const KIND_BADGE: Record<string, string> = {
  recipe: "bg-emerald-500/15 text-emerald-300",
  preset: "bg-indigo-500/15 text-indigo-300",
  technique: "bg-amber-500/15 text-amber-300",
  template: "bg-sky-500/15 text-sky-300",
};

export default function LibraryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = use(params);
  const cat = decodeURIComponent(category);
  const [skills, setSkills] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const d = await (await fetch(`/api/skills?category=${encodeURIComponent(cat)}`)).json();
    setSkills(d.skills ?? []);
    if (cat === "Video") {
      const c = await (await fetch("/api/catalog")).json();
      setCatalog(c.catalog);
    }
    setLoading(false);
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [cat]);

  async function remove(id: number) {
    if (!confirm("Delete this skill?")) return;
    await fetch(`/api/skills/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">{cat} library</h1>
      <div className="mb-5 text-xs text-[var(--muted)]">
        Reusable skills, presets and techniques for the {cat.toLowerCase()} layer. Seeded from the automation system docs; grow it via "Save as skill" on any timeline segment.
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[var(--muted)]">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {skills.map((s) => (
              <div key={s.id} className="panel p-4">
                <div className="mb-1 flex items-center gap-2">
                  <span className={`badge ${KIND_BADGE[s.kind] ?? "bg-white/5"}`}>{s.kind}</span>
                  {!!s.is_seed && <span className="badge bg-white/5 text-[var(--muted)]">seed</span>}
                  {!s.is_seed && (
                    <button className="ml-auto text-xs text-[var(--muted)] hover:text-rose-300" onClick={() => remove(s.id)}>✕</button>
                  )}
                </div>
                <div className="text-sm font-semibold">{s.title}</div>
                <div className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{s.description}</div>
                {s.source_ref && <div className="mt-2 truncate text-[10px] text-[var(--muted)]/70">src: {s.source_ref}</div>}
                <div className="mt-2 flex items-center gap-2">
                  {s.preview_url && <a className="btn !py-0.5 text-xs" href={s.preview_url} target="_blank" rel="noreferrer">Preview ↗</a>}
                  <details className="text-[10px] text-[var(--muted)]">
                    <summary className="cursor-pointer">payload</summary>
                    <pre className="mt-1 max-h-40 max-w-[260px] overflow-auto rounded bg-black/30 p-2">{pretty(s.payload)}</pre>
                  </details>
                  <span className="ml-auto text-[10px] text-[var(--muted)]/60">{fmtDate(s.created_at)}</span>
                </div>
              </div>
            ))}
            {!skills.length && <div className="col-span-full py-10 text-center text-sm text-[var(--muted)]">No skills saved in this category yet.</div>}
          </div>

          {cat === "Video" && catalog?.recipes?.length > 0 && (
            <div className="mt-8">
              <div className="mb-2 text-sm font-bold">Live Remotion recipe catalog <span className="text-xs font-normal text-[var(--muted)]">(from remotion service /catalog)</span></div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {catalog.recipes.map((r: any) => (
                  <div key={r.recipeId} className="panel p-4">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="badge bg-emerald-500/15 text-emerald-300">recipe</span>
                      <span className="badge bg-white/5 text-[var(--muted)]">{r.treatment}</span>
                      {r.verified && <span className="badge bg-emerald-500/15 text-emerald-300">verified</span>}
                    </div>
                    <div className="text-sm font-semibold">{r.recipeId} <span className="text-xs font-normal text-[var(--muted)]">· {r.composition}</span></div>
                    <div className="mt-1 text-xs text-[var(--muted)]">{r.whenToUse ?? r.description}</div>
                    <details className="mt-2 text-[10px] text-[var(--muted)]">
                      <summary className="cursor-pointer">inputPropsTemplate + slots</summary>
                      <pre className="mt-1 max-h-48 overflow-auto rounded bg-black/30 p-2">{JSON.stringify({ slots: r.slots, inputPropsTemplate: r.inputPropsTemplate }, null, 2)}</pre>
                    </details>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function pretty(p: string) {
  try { return JSON.stringify(JSON.parse(p), null, 2); } catch { return p; }
}
