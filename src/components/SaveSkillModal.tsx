"use client";

import { useState } from "react";

const CATEGORIES = ["Video", "Text", "Audio", "Caption", "Image", "Animations", "Transitions"];

export default function SaveSkillModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: { title?: string; description?: string; payload?: Record<string, unknown>; sourceRef?: string; previewUrl?: string };
  onClose: () => void;
  onSaved: () => void;
}) {
  const [category, setCategory] = useState("Video");
  const [kind, setKind] = useState("preset");
  const [title, setTitle] = useState(initial.title ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!title.trim()) { setError("Title required"); return; }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, kind, title, description, payload: initial.payload ?? {}, sourceRef: initial.sourceRef ?? "", previewUrl: initial.previewUrl ?? "" }),
      });
      if (!res.ok) throw new Error(await res.text());
      onSaved();
      onClose();
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="panel w-[440px] p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 text-sm font-bold">Save as skill / preset</div>
        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Category</label>
        <select className="input mb-3" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Kind</label>
        <select className="input mb-3" value={kind} onChange={(e) => setKind(e.target.value)}>
          {["preset", "recipe", "technique", "template"].map((k) => <option key={k}>{k}</option>)}
        </select>
        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Title</label>
        <input className="input mb-3" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Description / why it works</label>
        <textarea className="input mb-3 h-24 resize-none" value={description} onChange={(e) => setDescription(e.target.value)} />
        {initial.payload && (
          <details className="mb-3 text-xs text-[var(--muted)]">
            <summary className="cursor-pointer">Captured payload</summary>
            <pre className="mt-1 max-h-32 overflow-auto rounded bg-black/30 p-2 text-[10px]">{JSON.stringify(initial.payload, null, 2)}</pre>
          </details>
        )}
        {error && <div className="mb-3 text-xs text-rose-300">{error}</div>}
        <div className="flex justify-end gap-2">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save skill"}</button>
        </div>
      </div>
    </div>
  );
}
