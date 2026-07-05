import { NextResponse } from "next/server";
import { listAllExecutions, listWorkflows } from "@/lib/n8n";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [execs, workflows] = await Promise.all([listAllExecutions(50), listWorkflows()]);
    const names = new Map(workflows.map((w) => [w.id, w.name]));
    return NextResponse.json({
      executions: execs.map((e) => ({ ...e, workflowName: names.get(e.workflowId) ?? e.workflowId })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}
