import { NextRequest, NextResponse } from "next/server";
import { listObjects, objectUrl } from "@/lib/minio";

export const dynamic = "force-dynamic";

const BUCKETS = ["pov-guy", "vector-style", "real-broll"];

export async function GET(req: NextRequest) {
  const bucket = req.nextUrl.searchParams.get("bucket") ?? "";
  const prefix = req.nextUrl.searchParams.get("prefix") ?? "";
  if (!bucket) return NextResponse.json({ buckets: BUCKETS });
  if (!BUCKETS.includes(bucket)) return NextResponse.json({ error: "unknown bucket" }, { status: 400 });
  try {
    const listing = await listObjects(bucket, prefix, "/");
    return NextResponse.json({
      bucket,
      prefix,
      prefixes: listing.prefixes,
      objects: listing.objects.map((o) => ({ ...o, url: objectUrl(bucket, o.key) })),
      truncated: listing.truncated,
    });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}
