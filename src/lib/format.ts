export function fmtTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return "–";
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${String(m).padStart(2, "0")}:${s.toFixed(1).padStart(4, "0")}`;
}

export function fmtBytes(n?: number): string {
  if (!n) return "";
  if (n > 1e9) return `${(n / 1e9).toFixed(1)} GB`;
  if (n > 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  if (n > 1e3) return `${(n / 1e3).toFixed(0)} KB`;
  return `${n} B`;
}

export function fmtDate(iso?: string): string {
  if (!iso) return "–";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function statusClasses(status: string): string {
  const s = (status || "").toLowerCase();
  if (["done", "success"].includes(s)) return "bg-emerald-500/15 text-emerald-300";
  if (["processing", "running", "waiting"].includes(s)) return "bg-amber-500/15 text-amber-300";
  if (["error", "failed", "crashed"].includes(s)) return "bg-rose-500/15 text-rose-300";
  if (["canceled"].includes(s)) return "bg-slate-500/15 text-slate-300";
  return "bg-indigo-500/15 text-indigo-300";
}

export const SOURCE_BADGE: Record<string, string> = {
  real: "bg-sky-500/15 text-sky-300",
  povguy: "bg-fuchsia-500/15 text-fuchsia-300",
  pasttense: "bg-teal-500/15 text-teal-300",
};

export const SOURCE_NAME: Record<string, string> = {
  real: "Real",
  povguy: "POV Guy",
  pasttense: "Past Tense",
};
