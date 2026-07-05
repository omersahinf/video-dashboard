import { getExecutionData } from "../n8n";

const cache = new Map<string, { at: number; data: any }>();
const TTL = 5 * 60 * 1000;

export async function cachedExecData(id: number | string): Promise<any | null> {
  const key = String(id);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  try {
    const data = await getExecutionData(id);
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch {
    return null;
  }
}
