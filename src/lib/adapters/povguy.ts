import { listObjects, listAllObjects, objectUrl } from "../minio";
import { listExecutions, nodeItems } from "../n8n";
import { nocoRows } from "../nocodb";
import { cachedExecData } from "./execCache";
import { AssetGroup, ProjectDetail, ProjectSummary, TimelineTrack, assetTypeOf } from "./types";

const BUCKET = "pov-guy";
const VIDEOS_PREFIX = "pov-guy-channel/videos/";
const CHANNEL_TABLE = "m2aex06hwppuxdk";
const VIDEOGEN_WORKFLOWS = [
  { id: "WjyGWr9n4CPwtcEZ", name: "Video Generation (prod)" },
  { id: "6UQyShyZfYRE4Us2", name: "Video Generation (test)" },
];

function folderToTitle(folder: string): string {
  return folder.replace(/_/g, " ");
}

export async function listPovProjects(): Promise<ProjectSummary[]> {
  const [listing, rows] = await Promise.all([
    listObjects(BUCKET, VIDEOS_PREFIX, "/"),
    nocoRows(CHANNEL_TABLE).catch(() => []),
  ]);
  const folders = listing.prefixes
    .map((p) => p.replace(VIDEOS_PREFIX, "").replace(/\/$/, ""))
    .filter(Boolean);

  return folders.map((folder) => {
    const title = folderToTitle(folder);
    const row = rows.find((r: any) => (r["Video Title"] ?? "").replace(/_/g, " ").trim() === title.trim());
    return {
      source: "povguy" as const,
      id: folder,
      title,
      status: row?.Progress ?? "unknown",
      createdAt: row?.CreatedAt ?? "",
      outputType: "final video",
      thumbnailUrl: objectUrl(BUCKET, `${VIDEOS_PREFIX}${folder}/chunks/chunk_1/images/image_1.png`),
      finalVideoUrl: objectUrl(BUCKET, `${VIDEOS_PREFIX}${folder}/${folder}.mp4`),
    };
  });
}

export async function getPovProject(id: string): Promise<ProjectDetail | null> {
  const prefix = `${VIDEOS_PREFIX}${id}/`;
  const [objects, rows] = await Promise.all([
    listAllObjects(BUCKET, prefix, 3000),
    nocoRows(CHANNEL_TABLE).catch(() => [] as any[]),
  ]);
  if (!objects.length) return null;
  const title = folderToTitle(id);
  const row = rows.find((r: any) => (r["Video Title"] ?? "").replace(/_/g, " ").trim() === title.trim());

  const finalObj = objects.find((o) => o.key === `${prefix}${id}.mp4`);
  const voiceoverObj = objects.find((o) => o.key.endsWith("full_voiceover.mp3"));
  const chunkVideos = objects
    .filter((o) => /\/chunks\/chunk_\d+\.mp4$/.test(o.key))
    .sort((a, b) => chunkNo(a.key) - chunkNo(b.key));

  // Asset groups: final, voiceover, chunks, then images per chunk
  const groups: AssetGroup[] = [];
  if (finalObj) groups.push({ name: "final", items: [{ key: finalObj.key, url: objectUrl(BUCKET, finalObj.key), type: "video", size: finalObj.size }] });
  if (voiceoverObj) groups.push({ name: "voiceover", items: [{ key: voiceoverObj.key, url: objectUrl(BUCKET, voiceoverObj.key), type: "audio", size: voiceoverObj.size }] });
  if (chunkVideos.length) groups.push({ name: "chunks", items: chunkVideos.map((o) => ({ key: o.key, url: objectUrl(BUCKET, o.key), type: "video" as const, size: o.size })) });
  const imageObjs = objects.filter((o) => /\/images\/image_\d+\.png$/.test(o.key));
  const byChunk = new Map<number, typeof imageObjs>();
  for (const o of imageObjs) {
    const c = chunkNo(o.key);
    if (!byChunk.has(c)) byChunk.set(c, []);
    byChunk.get(c)!.push(o);
  }
  for (const [c, objs] of [...byChunk.entries()].sort((a, b) => a[0] - b[0])) {
    groups.push({
      name: `chunk_${c} images`,
      items: objs.sort((a, b) => imageNo(a.key) - imageNo(b.key)).map((o) => ({ key: o.key, url: objectUrl(BUCKET, o.key), type: "image" as const, size: o.size })),
    });
  }

  const base: ProjectDetail = {
    source: "povguy",
    id,
    title,
    status: row?.Progress ?? "unknown",
    createdAt: row?.CreatedAt ?? "",
    outputType: "final video",
    finalVideoUrl: finalObj ? objectUrl(BUCKET, finalObj.key) : undefined,
    voiceoverUrl: voiceoverObj ? objectUrl(BUCKET, voiceoverObj.key) : undefined,
    thumbnailUrl: imageObjs.length ? objectUrl(BUCKET, imageObjs[0].key) : undefined,
    tracks: [],
    assets: groups,
    timelineSource: "storage-only",
  };

  // Timeline from a matching Video Generation execution (if still within n8n retention)
  const sections = await findSections(title);
  if (sections) {
    const scriptTrack: TimelineTrack = {
      id: "script", name: "Script", type: "script",
      items: sections.map((s: any, i: number) => ({
        id: `s${i}`, label: s.section_title ?? s.text?.slice(0, 60) ?? `section ${i + 1}`,
        start: Number(s.section_start_time ?? 0), end: Number(s.section_end_time ?? 0),
        meta: { type: s.section_type, summary: s.section_summary, text: s.text, level: s.level },
      })),
    };
    const clipTrack: TimelineTrack = {
      id: "clips", name: "Chunks", type: "clips",
      items: sections.map((s: any, i: number) => {
        const level = Number(s.level ?? i + 1);
        const clip = chunkVideos.find((o) => chunkNo(o.key) === level);
        return {
          id: `c${i}`, label: `chunk_${level}`,
          start: Number(s.section_start_time ?? 0), end: Number(s.section_end_time ?? 0),
          url: clip ? objectUrl(BUCKET, clip.key) : undefined, kind: "video" as const,
          meta: { sectionType: s.section_type, level },
        };
      }),
    };
    const tracks: TimelineTrack[] = [scriptTrack, clipTrack];
    if (base.voiceoverUrl) {
      const dur = Math.max(...sections.map((s: any) => Number(s.section_end_time ?? 0)));
      tracks.push({ id: "narration", name: "Narration", type: "audio", items: [{ id: "vo", label: "full_voiceover.mp3", start: 0, end: dur, url: base.voiceoverUrl, kind: "audio" }] });
      base.duration = dur;
    }
    tracks.push({ id: "music", name: "Music", type: "music", items: [] });
    const words: any[] = [];
    for (const s of sections) for (const w of s.words ?? []) words.push(w);
    tracks.push({
      id: "captions", name: "Captions", type: "captions",
      items: words.slice(0, 4000).map((w: any, i: number) => ({
        id: `w${i}`, label: String(w.word ?? "").trim(), start: Number(w.start ?? 0), end: Number(w.end ?? 0), kind: "word",
      })),
    });
    base.tracks = tracks;
    base.script = sections.map((s: any) => s.text).filter(Boolean).join("\n\n");
    base.timelineSource = "execution";
  } else {
    base.tracks = [
      {
        id: "clips", name: "Chunks", type: "clips",
        items: chunkVideos.map((o, i) => ({ id: `c${i}`, label: `chunk_${chunkNo(o.key)}`, start: -1, end: -1, url: objectUrl(BUCKET, o.key), kind: "video" as const })),
      },
      { id: "narration", name: "Narration", type: "audio", items: base.voiceoverUrl ? [{ id: "vo", label: "full_voiceover.mp3", start: -1, end: -1, url: base.voiceoverUrl, kind: "audio" as const }] : [] },
    ];
  }
  return base;
}

async function findSections(title: string): Promise<any[] | null> {
  for (const wf of VIDEOGEN_WORKFLOWS) {
    const execs = await listExecutions(wf.id, 8).catch(() => []);
    for (const e of execs) {
      if (e.status !== "success") continue;
      const data = await cachedExecData(e.id);
      if (!data) continue;
      const trigger = nodeItems(data, "When Executed by Another Workflow")[0];
      const execTitle = String(trigger?.["Video Title"] ?? "").trim();
      if (execTitle && execTitle.replace(/_/g, " ") === title.trim()) {
        const sections = nodeItems(data, "Split Out");
        if (sections.length) return sections;
      }
    }
  }
  return null;
}

function chunkNo(key: string): number {
  return Number(key.match(/chunk_(\d+)/)?.[1] ?? 0);
}
function imageNo(key: string): number {
  return Number(key.match(/image_(\d+)\.png$/)?.[1] ?? 0);
}
