"use client";

import { useMemo, useRef, useState } from "react";
import Waveform from "./Waveform";
import { fmtTime } from "@/lib/format";

export type TLItem = {
  id: string; label: string; start: number; end: number;
  url?: string; kind?: string; meta?: Record<string, unknown>;
};
export type TLTrack = { id: string; name: string; type: string; items: TLItem[] };

const TRACK_COLORS: Record<string, string> = {
  script: "bg-indigo-500/70 hover:bg-indigo-400/80",
  clips: "bg-teal-600/70 hover:bg-teal-500/80",
  captions: "bg-sky-600/60 hover:bg-sky-500/70",
  overlays: "bg-purple-500/70 hover:bg-purple-400/80",
};

export default function Timeline({
  tracks,
  duration,
  currentTime,
  selectedId,
  onSelect,
  onSeek,
}: {
  tracks: TLTrack[];
  duration: number;
  currentTime: number;
  selectedId?: string;
  onSelect: (trackId: string, item: TLItem) => void;
  onSeek: (t: number) => void;
}) {
  const [pxPerSec, setPxPerSec] = useState(24);
  const scrollRef = useRef<HTMLDivElement>(null);

  const dur = useMemo(() => {
    let d = duration || 0;
    for (const t of tracks) for (const it of t.items) if (it.end > d) d = it.end;
    return Math.max(d, 1);
  }, [tracks, duration]);

  const laneWidth = Math.ceil(dur * pxPerSec) + 40;
  const timed = tracks.some((t) => t.items.some((i) => i.start >= 0));

  function laneClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const t = (e.clientX - rect.left) / pxPerSec;
    if (t >= 0 && t <= dur) onSeek(t);
  }

  // group caption words into readable chips
  function prepareItems(track: TLTrack): TLItem[] {
    if (track.type !== "captions" || track.items.length <= 400) return track.items;
    const grouped: TLItem[] = [];
    for (let i = 0; i < track.items.length; i += 8) {
      const slice = track.items.slice(i, i + 8);
      grouped.push({
        id: `g${i}`,
        label: slice.map((w) => w.label).join(" "),
        start: slice[0].start,
        end: slice[slice.length - 1].end,
        kind: "word",
      });
    }
    return grouped;
  }

  const ticks = useMemo(() => {
    const step = pxPerSec >= 40 ? 1 : pxPerSec >= 16 ? 5 : 10;
    const arr: number[] = [];
    for (let t = 0; t <= dur; t += step) arr.push(t);
    return arr;
  }, [dur, pxPerSec]);

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-1.5">
        <div className="text-xs font-semibold text-[var(--muted)]">TIMELINE {timed ? "" : "· untimed (storage-only)"}</div>
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <span>{fmtTime(currentTime)} / {fmtTime(dur)}</span>
          <button className="btn !px-2 !py-0.5" onClick={() => setPxPerSec((p) => Math.max(4, p / 1.5))}>−</button>
          <button className="btn !px-2 !py-0.5" onClick={() => setPxPerSec((p) => Math.min(200, p * 1.5))}>+</button>
        </div>
      </div>
      <div className="overflow-x-auto" ref={scrollRef}>
        <div style={{ width: laneWidth + 112 }}>
          {/* ruler */}
          <div className="flex border-b border-[var(--border)]">
            <div className="w-28 shrink-0" />
            <div className="relative h-6 cursor-pointer" style={{ width: laneWidth }} onClick={laneClick}>
              {ticks.map((t) => (
                <div key={t} className="absolute top-0 h-full border-l border-[var(--border)] pl-1 text-[9px] text-[var(--muted)]" style={{ left: t * pxPerSec }}>
                  {t}s
                </div>
              ))}
              {timed && (
                <div className="absolute top-0 z-20 h-full w-[2px] bg-rose-400" style={{ left: currentTime * pxPerSec }} />
              )}
            </div>
          </div>
          {tracks.map((track) => (
            <div key={track.id} className="flex border-b border-[var(--border)]/60">
              <div className="flex w-28 shrink-0 items-center border-r border-[var(--border)] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[var(--muted)]">
                {track.name}
              </div>
              <div
                className="relative cursor-pointer py-1"
                style={{ width: laneWidth, minHeight: track.type === "audio" ? 52 : 34 }}
                onClick={laneClick}
              >
                {timed && (
                  <div className="pointer-events-none absolute top-0 z-20 h-full w-[2px] bg-rose-400/70" style={{ left: currentTime * pxPerSec }} />
                )}
                {track.type === "audio" && track.items[0]?.url ? (
                  <div onClick={(e) => e.stopPropagation()}>
                    <Waveform url={track.items[0].url} pxPerSec={pxPerSec} onSeek={onSeek} />
                  </div>
                ) : track.type === "music" && !track.items.length ? (
                  <div className="px-2 py-2 text-[10px] italic text-[var(--muted)]/60">no music track in this pipeline yet</div>
                ) : (
                  prepareItems(track).map((it, idx) =>
                    it.start >= 0 ? (
                      <div
                        key={it.id}
                        onClick={(e) => { e.stopPropagation(); onSelect(track.id, it); if (it.start >= 0) onSeek(it.start); }}
                        title={it.label}
                        className={`absolute top-1 z-10 overflow-hidden rounded-md border px-1.5 py-0.5 text-[10px] leading-tight text-white ${TRACK_COLORS[track.type] ?? "bg-slate-600/70"} ${selectedId === `${track.id}:${it.id}` ? "border-white" : "border-transparent"}`}
                        style={{ left: it.start * pxPerSec, width: Math.max((it.end - it.start) * pxPerSec - 2, 14), height: track.type === "captions" ? 20 : 26 }}
                      >
                        {track.type === "clips" && <span className="mr-1 opacity-70">{it.kind === "photo" || it.kind === "image" ? "🖼" : "🎬"}</span>}
                        {it.label}
                      </div>
                    ) : (
                      <div
                        key={it.id}
                        onClick={(e) => { e.stopPropagation(); onSelect(track.id, it); }}
                        title={it.label}
                        className={`relative mr-1 inline-block cursor-pointer overflow-hidden rounded-md border px-1.5 py-1 align-top text-[10px] text-white ${TRACK_COLORS[track.type] ?? "bg-slate-600/70"} ${selectedId === `${track.id}:${it.id}` ? "border-white" : "border-transparent"}`}
                        style={{ maxWidth: 180, marginLeft: idx === 0 ? 4 : 0 }}
                      >
                        {it.kind === "photo" || it.kind === "image" ? "🖼 " : "🎬 "}
                        {it.label}
                      </div>
                    )
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
