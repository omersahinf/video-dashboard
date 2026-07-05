"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Timeline, { TLItem, TLTrack } from "@/components/Timeline";
import SaveSkillModal from "@/components/SaveSkillModal";
import { fmtBytes, fmtDate, statusClasses, SOURCE_BADGE, SOURCE_NAME } from "@/lib/format";

type Detail = {
  source: string; id: string; title: string; status: string; createdAt: string;
  outputType: string; finalVideoUrl?: string; voiceoverUrl?: string; duration?: number;
  workflowName?: string; executionId?: number; script?: string;
  timelineSource: string;
  tracks: TLTrack[];
  assets: { name: string; items: { key: string; url: string; type: string; size?: number }[] }[];
};

export default function ProjectPage({ params }: { params: Promise<{ source: string; id: string[] }> }) {
  const { source, id } = use(params);
  const idPath = id.join("/");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<{ trackId: string; item: TLItem } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [skillModal, setSkillModal] = useState<any>(null);
  const [flagNote, setFlagNote] = useState("");
  const [flags, setFlags] = useState<any[]>([]);
  const [tab, setTab] = useState<"timeline" | "assets" | "script">("timeline");
  const videoRef = useRef<HTMLVideoElement>(null);

  const projectRef = `${source}/${idPath}`;

  useEffect(() => {
    fetch(`/api/projects/${source}/${id.map(encodeURIComponent).join("/")}`)
      .then(async (r) => { if (!r.ok) throw new Error((await r.json()).error ?? r.status); return r.json(); })
      .then(setDetail)
      .catch((e) => setError(String(e?.message ?? e)));
    fetch(`/api/flags?project=${encodeURIComponent(projectRef)}`)
      .then((r) => r.json())
      .then((d) => setFlags(d.flags ?? []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, idPath]);

  const mainVideo = previewUrl ?? detail?.finalVideoUrl ?? null;
  const timed = useMemo(() => detail?.tracks.some((t) => t.items.some((i) => i.start >= 0)) ?? false, [detail]);

  function onSeek(t: number) {
    setCurrentTime(t);
    if (videoRef.current && mainVideo === detail?.finalVideoUrl) {
      videoRef.current.currentTime = t;
    }
  }

  function onSelect(trackId: string, item: TLItem) {
    setSelected({ trackId, item });
    if (item.url && (item.kind === "video" || item.kind === "photo" || item.kind === "image")) {
      // keep main preview on final video when timed; show asset preview in inspector instead
      if (!timed || !detail?.finalVideoUrl) setPreviewUrl(item.url);
    }
  }

  async function saveFlag() {
    if (!flagNote.trim()) return;
    await fetch("/api/flags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectRef, assetRef: selected?.item.url ?? selected?.item.label ?? "", note: flagNote }),
    });
    setFlagNote("");
    const d = await (await fetch(`/api/flags?project=${encodeURIComponent(projectRef)}`)).json();
    setFlags(d.flags ?? []);
  }

  if (error) return <div className="p-8 text-sm text-rose-300">Failed to load project: {error}</div>;
  if (!detail) return <div className="p-8 text-sm text-[var(--muted)]">Loading project…</div>;

  const item = selected?.item;

  return (
    <div className="flex h-screen flex-col">
      {/* header */}
      <div className="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-2)] px-4 py-2.5">
        <Link href="/" className="btn !px-2 !py-1">←</Link>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold">{detail.title}</div>
          <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
            <span className={`badge ${SOURCE_BADGE[detail.source] ?? ""}`}>{SOURCE_NAME[detail.source]}</span>
            <span className={`badge ${statusClasses(detail.status)}`}>{detail.status}</span>
            <span className="badge bg-white/5">{detail.outputType}</span>
            <span className={`badge ${detail.timelineSource === "execution" ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-500/15 text-slate-300"}`}>
              {detail.timelineSource === "execution" ? "timed from execution" : "storage-only"}
            </span>
            {detail.executionId ? <span>exec {detail.executionId}</span> : null}
            {detail.createdAt ? <span>· {fmtDate(detail.createdAt)}</span> : null}
          </div>
        </div>
        <div className="ml-auto flex gap-2">
          {(["timeline", "assets", "script"] as const).map((t) => (
            <button key={t} className={`btn !py-1 ${tab === t ? "!bg-[var(--accent)] !border-[var(--accent)] text-white" : ""}`} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* preview */}
          <div className="flex min-h-0 flex-1 items-center justify-center bg-black/50 p-3">
            {mainVideo ? (
              <video
                ref={videoRef}
                key={mainVideo}
                src={mainVideo}
                controls
                className="max-h-full max-w-full rounded-lg"
                onTimeUpdate={(e) => setCurrentTime((e.target as HTMLVideoElement).currentTime)}
              />
            ) : (
              <div className="text-sm text-[var(--muted)]">No final video for this run — select an asset below.</div>
            )}
          </div>
          {previewUrl && previewUrl !== detail.finalVideoUrl && (
            <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-2)] px-3 py-1 text-[11px] text-[var(--muted)]">
              <span className="truncate">previewing asset: {previewUrl.split("/").pop()}</span>
              {detail.finalVideoUrl && <button className="btn !py-0.5" onClick={() => setPreviewUrl(null)}>back to final video</button>}
            </div>
          )}

          {/* bottom area */}
          <div className="max-h-[45%] overflow-y-auto border-t border-[var(--border)] bg-[var(--bg)] p-3">
            {tab === "timeline" && (
              <Timeline
                tracks={detail.tracks}
                duration={detail.duration ?? 0}
                currentTime={currentTime}
                selectedId={selected ? `${selected.trackId}:${selected.item.id}` : undefined}
                onSelect={onSelect}
                onSeek={onSeek}
              />
            )}
            {tab === "assets" && (
              <div className="space-y-4">
                {detail.assets.map((g) => (
                  <div key={g.name}>
                    <div className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{g.name} ({g.items.length})</div>
                    <div className="grid grid-cols-3 gap-2 md:grid-cols-5 xl:grid-cols-7">
                      {g.items.map((a) => (
                        <button
                          key={a.key}
                          onClick={() => { setPreviewUrl(a.url); setSelected({ trackId: "assets", item: { id: a.key, label: a.key.split("/").pop() ?? "", start: -1, end: -1, url: a.url, kind: a.type as any } }); }}
                          className="panel overflow-hidden text-left transition hover:border-[var(--accent)]"
                        >
                          <div className="h-20 bg-black/40">
                            {a.type === "image" ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={a.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                            ) : a.type === "video" ? (
                              <video src={`${a.url}#t=0.5`} preload="metadata" muted className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center text-lg">🎵</div>
                            )}
                          </div>
                          <div className="truncate px-1.5 py-1 text-[10px] text-[var(--muted)]">{a.key.split("/").pop()} {a.size ? `· ${fmtBytes(a.size)}` : ""}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {tab === "script" && (
              <div className="panel whitespace-pre-wrap p-4 text-sm leading-relaxed text-[var(--text)]">
                {detail.script || "No script data available (execution outside n8n retention window)."}
              </div>
            )}
          </div>
        </div>

        {/* inspector */}
        <div className="w-[300px] shrink-0 overflow-y-auto border-l border-[var(--border)] bg-[var(--bg-2)] p-3">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Inspector</div>
          {!item ? (
            <div className="text-xs text-[var(--muted)]">Select a block on the timeline or an asset to inspect it.</div>
          ) : (
            <div className="space-y-3">
              <div className="panel p-2.5">
                <div className="mb-1 text-xs font-semibold">{item.label}</div>
                {item.start >= 0 && (
                  <div className="text-[11px] text-[var(--muted)]">{item.start.toFixed(2)}s → {item.end.toFixed(2)}s ({(item.end - item.start).toFixed(2)}s)</div>
                )}
                {item.url && (item.kind === "photo" || item.kind === "image") && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt="" className="mt-2 w-full rounded-lg" />
                )}
                {item.url && item.kind === "video" && (
                  <video src={item.url} controls preload="metadata" className="mt-2 w-full rounded-lg" />
                )}
              </div>
              {item.meta && Object.keys(item.meta).length > 0 && (
                <div className="panel p-2.5 text-[11px]">
                  {Object.entries(item.meta).map(([k, v]) => (
                    <div key={k} className="mb-1.5">
                      <span className="font-semibold text-[var(--muted)]">{k}: </span>
                      <span className="break-words">{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {item.url && <a className="btn" href={item.url} target="_blank" rel="noreferrer">Open in MinIO ↗</a>}
                <button
                  className="btn btn-primary"
                  onClick={() =>
                    setSkillModal({
                      title: item.label,
                      description: "",
                      payload: { ...item.meta, url: item.url, start: item.start, end: item.end, project: projectRef },
                      sourceRef: projectRef,
                      previewUrl: item.url ?? "",
                    })
                  }
                >
                  ★ Save as skill
                </button>
              </div>
              <div className="panel p-2.5">
                <div className="mb-1.5 text-[11px] font-semibold text-[var(--muted)]">Flag an issue on this segment</div>
                <textarea className="input h-16 resize-none text-xs" placeholder="e.g. wrong asset, bad framing…" value={flagNote} onChange={(e) => setFlagNote(e.target.value)} />
                <button className="btn mt-2 w-full justify-center" onClick={saveFlag}>⚑ Flag issue</button>
              </div>
            </div>
          )}
          {flags.length > 0 && (
            <div className="mt-4">
              <div className="mb-1.5 text-[11px] font-bold uppercase text-[var(--muted)]">Flags on this project ({flags.length})</div>
              {flags.map((f) => (
                <div key={f.id} className="panel mb-1.5 p-2 text-[11px]">
                  <div className="text-amber-300">⚑ {f.note}</div>
                  <div className="mt-0.5 truncate text-[10px] text-[var(--muted)]">{f.asset_ref}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {skillModal && <SaveSkillModal initial={skillModal} onClose={() => setSkillModal(null)} onSaved={() => {}} />}
    </div>
  );
}
