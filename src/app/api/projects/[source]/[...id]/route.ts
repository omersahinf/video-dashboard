import { NextRequest, NextResponse } from "next/server";
import { getProject } from "@/lib/adapters";
import { SourceId } from "@/lib/adapters/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ source: string; id: string[] }> }
) {
  const { source, id } = await ctx.params;
  if (!["real", "povguy", "pasttense"].includes(source)) {
    return NextResponse.json({ error: "unknown source" }, { status: 400 });
  }
  try {
    const project = await getProject(source as SourceId, id.map(decodeURIComponent).join("/"));
    if (!project) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(project);
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}
