import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = getDb();
  const row = db.prepare("SELECT is_seed FROM skills WHERE id=?").get(Number(id)) as { is_seed: number } | undefined;
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  db.prepare("DELETE FROM skills WHERE id=?").run(Number(id));
  return NextResponse.json({ ok: true });
}
