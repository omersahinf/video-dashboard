"use client";

import { useEffect, useState } from "react";
import { fmtBytes } from "@/lib/format";

export default function LocalPage() {
  const [bucket, setBucket] = useState("real-broll");
  const [prefix, setPrefix] = useState("");
  const [data, setData] = useState<any>(null);
  const [preview, setPreview] = useState<{ url: string; type: string } | null>(null);

  useEffect(() => {
    fetch(`/api/minio?bucket=${bucket}&prefix=${encodeURIComponent(prefix)}`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ error: "failed" }));
  }, [bucket, prefix]);

  const crumbs = prefix.split("/").filter(Boolean);

  return (
    <div className="flex h-screen">
      <div className="flex-1 overflow-y-auto p-6">
        <h1 className="text-xl font-bold">Local storage</h1>
        <div className="mb-4 text-xs text-[var(--muted)]">MinIO buckets — every generated asset lives here.</div>
        <div className="mb-3 flex gap-2">
          {["pov-guy", "vector-style", "real-broll"].map((b) => (
            <button key={b} className={`badge cursor-pointer border px-3 py-1 ${bucket === b ? "border-[var(--accent)] bg-[var(--accent)]/20 text-white" : "border-[var(--border)] text-[var(--muted)]"}`} onClick={() => { setBucket(b); setPrefix(""); }}>
              {b}
            </button>
          ))}
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-1 text-xs text-[var(--muted)]">
          <button className="hover:text-white" onClick={() => setPrefix("")}>{bucket}</button>
          {crumbs.map((c, i) => (
            <span key={i}>
              {" / "}
              <button className="hover:text-white" onClick={() => setPrefix(crumbs.slice(0, i + 1).join("/") + "/")}>{c}</button>
            </span>
          ))}
        </div>
        {!data ? (
          <div className="text-sm text-[var(--muted)]">Loading…</div>
        ) : (
          <div className="panel divide-y divide-[var(--border)]">
            {(data.prefixes ?? []).map((p: string) => (
              <button key={p} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5" onClick={() => setPrefix(p)}>
                📁 <span className="truncate">{p.replace(prefix, "")}</span>
              </button>
            ))}
            {(data.objects ?? []).map((o: any) => (
              <button key={o.key} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5" onClick={() => setPreview({ url: o.url, type: o.key.split(".").pop() ?? "" })}>
                {iconFor(o.key)} <span className="min-w-0 flex-1 truncate">{o.key.replace(prefix, "")}</span>
                <span className="text-[10px] text-[var(--muted)]">{fmtBytes(o.size)}</span>
              </button>
            ))}
            {!(data.prefixes ?? []).length && !(data.objects ?? []).length && (
              <div className="px-3 py-6 text-center text-xs text-[var(--muted)]">empty prefix</div>
            )}
          </div>
        )}
      </div>
      <div className="w-[380px] shrink-0 border-l border-[var(--border)] bg-[var(--bg-2)] p-4">
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Preview</div>
        {!preview ? (
          <div className="text-xs text-[var(--muted)]">Click a file to preview it.</div>
        ) : /mp4|mov|webm/.test(preview.type) ? (
          <video key={preview.url} src={preview.url} controls className="w-full rounded-lg" />
        ) : /png|jpg|jpeg|webp|gif/.test(preview.type) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview.url} alt="" className="w-full rounded-lg" />
        ) : /mp3|wav|m4a/.test(preview.type) ? (
          <audio src={preview.url} controls className="w-full" />
        ) : (
          <a className="btn" href={preview.url} target="_blank" rel="noreferrer">Download ↗</a>
        )}
        {preview && (
          <a className="btn mt-3 w-full justify-center" href={preview.url} target="_blank" rel="noreferrer">Open in MinIO ↗</a>
        )}
      </div>
    </div>
  );
}

function iconFor(key: string) {
  if (/\.(mp4|mov|webm)$/i.test(key)) return "🎬";
  if (/\.(png|jpg|jpeg|webp|gif)$/i.test(key)) return "🖼";
  if (/\.(mp3|wav|m4a)$/i.test(key)) return "🎵";
  return "📄";
}
