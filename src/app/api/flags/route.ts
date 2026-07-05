import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const project = req.nextUrl.searchParams.get("project");
  const db = getDb();
  const rows = project
    ? db.prepare("SELECT * FROM flags WHERE project_ref=? ORDER BY created_at DESC").all(project)
    : db.prepare("SELECT * FROM flags ORDER BY created_at DESC LIMIT 200").all();
  return NextResponse.json({ flags: rows });
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const projectRef = String(body.projectRef ?? "").trim();
  if (!projectRef) return NextResponse.json({ error: "projectRef required" }, { status: 400 });
  const db = getDb();
  const info = db
    .prepare("INSERT INTO flags (project_ref, asset_ref, note) VALUES (?,?,?)")
    .run(projectRef, String(body.assetRef ?? ""), String(body.note ?? ""));
  return NextResponse.json({ ok: true, id: info.lastInsertRowid });
}
