import { env } from "./env";

let cache: { at: number; data: any } | null = null;

export async function getCatalog(): Promise<any | null> {
  if (cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.data;
  try {
    const res = await fetch(`${env.remotionUrl}/catalog`, { cache: "no-store" });
    if (!res.ok) return cache?.data ?? null;
    const data = await res.json();
    cache = { at: Date.now(), data };
    return data;
  } catch {
    return cache?.data ?? null;
  }
}
