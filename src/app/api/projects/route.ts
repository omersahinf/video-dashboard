import { NextResponse } from "next/server";
import { listAllProjects } from "@/lib/adapters";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listAllProjects();
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}
