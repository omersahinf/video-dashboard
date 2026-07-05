import { env } from "./env";

async function n8nGet(path: string): Promise<any> {
  const res = await fetch(`${env.n8nUrl}/api/v1${path}`, {
    headers: { "X-N8N-API-KEY": env.n8nKey },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`n8n API ${path} -> HTTP ${res.status}`);
  return res.json();
}

export type ExecutionSummary = {
  id: number;
  workflowId: string;
  status: string;
  startedAt: string;
  stoppedAt: string | null;
};

export async function listExecutions(workflowId: string, limit = 20): Promise<ExecutionSummary[]> {
  const d = await n8nGet(`/executions?workflowId=${workflowId}&limit=${limit}`);
  return (d.data ?? []).map((e: any) => ({
    id: e.id, workflowId: e.workflowId, status: e.status,
    startedAt: e.startedAt, stoppedAt: e.stoppedAt ?? null,
  }));
}

export async function listAllExecutions(limit = 40): Promise<ExecutionSummary[]> {
  const d = await n8nGet(`/executions?limit=${limit}`);
  return (d.data ?? []).map((e: any) => ({
    id: e.id, workflowId: e.workflowId, status: e.status,
    startedAt: e.startedAt, stoppedAt: e.stoppedAt ?? null,
  }));
}

export async function getExecutionData(id: number | string): Promise<any> {
  return n8nGet(`/executions/${id}?includeData=true`);
}

export async function listWorkflows(): Promise<{ id: string; name: string; active: boolean }[]> {
  const d = await n8nGet(`/workflows?limit=200`);
  return (d.data ?? []).map((w: any) => ({ id: w.id, name: w.name, active: !!w.active }));
}

/** Extract first-run output items of a node from execution runData. */
export function nodeItems(exec: any, nodeName: string): any[] {
  const runs = exec?.data?.resultData?.runData?.[nodeName];
  if (!runs?.length) return [];
  try {
    return (runs[0].data.main[0] ?? []).map((it: any) => it.json);
  } catch {
    return [];
  }
}

export function nodeNames(exec: any): string[] {
  return Object.keys(exec?.data?.resultData?.runData ?? {});
}
