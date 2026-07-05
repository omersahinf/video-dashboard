"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, React.ReactNode> = {
  Video: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20M2 16h20M7 4v16M17 4v16"/></svg>
  ),
  Text: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6V4h16v2M12 4v16M9 20h6"/></svg>
  ),
  Audio: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 18V6l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>
  ),
  Caption: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 12h4M6 15h8M14 12h4"/></svg>
  ),
  Image: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>
  ),
  Animations: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3"/></svg>
  ),
  Transitions: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 3h5v5M8 21H3v-5M21 3l-7 7M3 21l7-7M16 21h5v-5M8 3H3v5M21 21l-7-7M3 3l7 7"/></svg>
  ),
  Local: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
  ),
  History: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 3"/></svg>
  ),
};

const ITEMS = [
  { name: "Video", href: "/library/Video" },
  { name: "Text", href: "/library/Text" },
  { name: "Audio", href: "/library/Audio" },
  { name: "Caption", href: "/library/Caption" },
  { name: "Image", href: "/library/Image" },
  { name: "Animations", href: "/library/Animations" },
  { name: "Transitions", href: "/library/Transitions" },
  { name: "Local", href: "/local" },
  { name: "History", href: "/history" },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-[72px] flex-col items-center gap-1 overflow-y-auto border-r border-[var(--border)] bg-[var(--bg-2)] py-3">
      <Link href="/" className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white" title="Dashboard">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>
      </Link>
      {ITEMS.map((it) => {
        const active = pathname.startsWith(it.href);
        return (
          <Link
            key={it.name}
            href={it.href}
            className={`flex w-16 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium transition ${
              active ? "bg-[var(--accent)]/20 text-[var(--accent-2)]" : "text-[var(--muted)] hover:bg-white/5 hover:text-white"
            }`}
          >
            {ICONS[it.name]}
            {it.name}
          </Link>
        );
      })}
    </aside>
  );
}
