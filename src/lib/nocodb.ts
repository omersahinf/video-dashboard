import { env } from "./env";

export async function nocoRows(tableId: string, limit = 100): Promise<any[]> {
  const res = await fetch(`${env.nocodbUrl}/api/v2/tables/${tableId}/records?limit=${limit}`, {
    headers: { "xc-token": env.nocodbToken },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`NocoDB ${tableId} -> HTTP ${res.status}`);
  const d = await res.json();
  return d.list ?? [];
}
