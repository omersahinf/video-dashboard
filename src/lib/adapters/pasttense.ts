import { listObjects, listAllObjects, objectUrl } from "../minio";
import { nocoRows } from "../nocodb";
import { AssetGroup, ProjectDetail, ProjectSummary, assetTypeOf } from "./types";

const BUCKET = "vector-style";
const CHANNEL_TABLE = "m01nrdt63ecg33h";

export async function listPastTenseProjects(): Promise<ProjectSummary[]> {
  const [pt, videos, rows] = await Promise.all([
    listObjects(BUCKET, "past-tense/", "/"),
    listObjects(BUCKET, "vector-style-channel/videos/", "/").catch(() => ({ prefixes: [] as string[], objects: [], truncated: false })),
    nocoRows(CHANNEL_TABLE).catch(() => []),
  ]);

  const out: ProjectSummary[] = [];
  for (const p of pt.prefixes) {
    const name = p.replace("past-tense/", "").replace(/\/$/, "");
    if (!name) continue;
    out.push({
      source: "pasttense",
      id: `past-tense/${name}`,
      title: `Past Tense — ${name}`,
      status: "artifacts",
      createdAt: "",
      outputType: "scene artifacts",
    });
  }
  for (const p of videos.prefixes) {
    const name = p.replace("vector-style-channel/videos/", "").replace(/\/$/, "");
    if (!name) continue;
    const row = (rows as any[]).find((r) => (r["Video Title"] ?? "").replace(/_/g, " ").trim() === name.replace(/_/g, " ").trim());
    out.push({
      source: "pasttense",
      id: `vector-style-channel/videos/${name}`,
      title: name.replace(/_/g, " "),
      status: row?.Progress ?? "unknown",
      createdAt: row?.CreatedAt ?? "",
      outputType: "final video",
      finalVideoUrl: objectUrl(BUCKET, `vector-style-channel/videos/${name}/${name}.mp4`),
    });
  }
  return out;
}

export async function getPastTenseProject(id: string): Promise<ProjectDetail | null> {
  const prefix = id.endsWith("/") ? id : `${id}/`;
  const objects = await listAllObjects(BUCKET, prefix, 2000);
  if (!objects.length) return null;

  const byExt: Record<string, AssetGroup> = {};
  for (const o of objects) {
    const t = assetTypeOf(o.key);
    if (!byExt[t]) byExt[t] = { name: t, items: [] };
    byExt[t].items.push({ key: o.key, url: objectUrl(BUCKET, o.key), type: t, size: o.size });
  }
  const groups = Object.values(byExt);
  const videos = byExt["video"]?.items ?? [];
  const images = byExt["image"]?.items ?? [];
  const name = id.split("/").filter(Boolean).pop() ?? id;

  return {
    source: "pasttense",
    id,
    title: id.startsWith("past-tense/") ? `Past Tense — ${name}` : name.replace(/_/g, " "),
    status: "artifacts",
    createdAt: "",
    outputType: id.startsWith("past-tense/") ? "scene artifacts" : "final video",
    finalVideoUrl: videos[0]?.url,
    thumbnailUrl: images[0]?.url,
    tracks: [
      {
        id: "clips", name: "Artifacts", type: "clips",
        items: [...videos, ...images].map((a, i) => ({
          id: `a${i}`, label: a.key.split("/").pop() ?? "", start: -1, end: -1, url: a.url,
          kind: a.type === "image" ? ("image" as const) : ("video" as const),
        })),
      },
    ],
    assets: groups,
    timelineSource: "storage-only",
  };
}
