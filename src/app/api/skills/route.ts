import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const CATEGORIES = ["Video", "Text", "Audio", "Caption", "Image", "Animations", "Transitions"];

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category");
  const db = getDb();
  const rows = category
    ? db.prepare("SELECT * FROM skills WHERE category=? ORDER BY created_at DESC").all(category)
    : db.prepare("SELECT * FROM skills ORDER BY created_at DESC").all();
  return NextResponse.json({ skills: rows, categories: CATEGORIES });
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const category = String(body.category ?? "");
  const title = String(body.title ?? "").trim();
  if (!CATEGORIES.includes(category)) return NextResponse.json({ error: "invalid category" }, { status: 400 });
  if (!title) return NextResponse.json({ error: "title required" }, { status: 400 });
  const db = getDb();
  const info = db
    .prepare("INSERT INTO skills (category, kind, title, description, payload, source_ref, preview_url) VALUES (?,?,?,?,?,?,?)")
    .run(
      category,
      String(body.kind ?? "preset"),
      title,
      String(body.description ?? ""),
      JSON.stringify(body.payload ?? {}),
      String(body.sourceRef ?? ""),
      String(body.previewUrl ?? "")
    );
  return NextResponse.json({ ok: true, id: info.lastInsertRowid });
}
