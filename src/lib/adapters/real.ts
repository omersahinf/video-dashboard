import { listObjects, listAllObjects, objectUrl } from "../minio";
import { listExecutions, nodeItems } from "../n8n";
import { cachedExecData } from "./execCache";
import { AssetGroup, ProjectDetail, ProjectSummary, TimelineTrack, assetTypeOf } from "./types";

const BUCKET = "real-broll";
const WORKFLOWS: { id: string; name: string }[] = [
  { id: "r6dyl9muoPHfAjVr", name: "Real Assembly - v3 (image-first)" },
  { id: "Aq0C2Q2RS2cxdELF", name: "Real Assembly - v2 (Visual Director)" },
  { id: "0wc6GSq9J48O7XKh", name: "Real Assembly - v1 (cardless)" },
];

export async function listRealProjects(): Promise<ProjectSummary[]> {
  const [listing, execsNested] = await Promise.all([
    listObjects(BUCKET, "proofs/", "/"),
    Promise.all(WORKFLOWS.map((w) => listExecutions(w.id, 20).catch(() => []))),
  ]);
  const execs = execsNested.flat();

  const folders = listing.prefixes
    .map((p) => p.replace(/^proofs\//, "").replace(/\/$/, ""))
    .filter(Boolean);

  return folders
    .map((folder) => {
      // Folder names end with an epoch-ms timestamp (e.g. REAL_v2_director_montage_1783185452458)
      const tsMatch = folder.match(/(\d{13})$/);
      const ts = tsMatch ? Number(tsMatch[1]) : null;
      let exec: (typeof execs)[number] | undefined;
      if (ts) {
        exec = execs.find((e) => Math.abs(new Date(e.startedAt).getTime() - ts) < 15 * 60 * 1000);
      }
      const wf = exec ? WORKFLOWS.find((w) => w.id === exec!.workflowId) : undefined;
      return {
        source: "real" as const,
        id: folder,
        title: folder.replace(/_\d{13}$/, "").replace(/_/g, " "),
        status: exec?.status ?? "unknown",
        createdAt: ts ? new Date(ts).toISOString() : (exec?.startedAt ?? ""),
        outputType: "montage proof",
        finalVideoUrl: objectUrl(BUCKET, `proofs/${folder}/sections/section_1.mp4`),
        workflowName: wf?.name,
        executionId: exec ? Number(exec.id) : undefined,
      };
    })
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function getRealProject(id: string): Promise<ProjectDetail | null> {
  const prefix = `proofs/${id}/`;
  const objects = await listAllObjects(BUCKET, prefix);
  if (!objects.length) return null;

  const groups: AssetGroup[] = [];
  for (const g of ["assets", "raw", "sections", "voiceover"]) {
    const items = objects
      .filter((o) => o.key.startsWith(`${prefix}${g}/`))
      .map((o) => ({ key: o.key, url: objectUrl(BUCKET, o.key), type: assetTypeOf(o.key), size: o.size }));
    if (items.length) groups.push({ name: g, items });
  }

  const voiceoverKey = objects.find((o) => o.key.endsWith("full_voiceover.mp3"))?.key;
  const finalKey = objects.find((o) => o.key.includes("/sections/"))?.key;

  const summaryList = await listRealProjects();
  const summary = summaryList.find((p) => p.id === id);

  const base: ProjectDetail = {
    source: "real",
    id,
    title: summary?.title ?? id,
    status: summary?.status ?? "unknown",
    createdAt: summary?.createdAt ?? "",
    outputType: "montage proof",
    finalVideoUrl: finalKey ? objectUrl(BUCKET, finalKey) : undefined,
    voiceoverUrl: voiceoverKey ? objectUrl(BUCKET, voiceoverKey) : undefined,
    workflowName: summary?.workflowName,
    executionId: summary?.executionId,
    tracks: [],
    assets: groups,
    timelineSource: "storage-only",
  };

  // Try to reconstruct the timeline from the matched execution
  if (summary?.executionId) {
    const exec = await cachedExecData(summary.executionId);
    if (exec) {
      const beats = nodeItems(exec, "Build Segment Jobs");
      const prep = nodeItems(exec, "Execute Full Voiceover Prep")[0];
      const result = nodeItems(exec, "Return Proof Result")[0];
      if (beats.length) {
        const scriptTrack: TimelineTrack = {
          id: "script", name: "Script", type: "script",
          items: beats.map((b: any, i: number) => ({
            id: `s${i}`, label: b.sentence ?? `beat ${i + 1}`,
            start: Number(b.t0 ?? 0), end: Number(b.t1 ?? 0),
            meta: { beatIndex: b.beatIndex },
          })),
        };
        const clipTrack: TimelineTrack = {
          id: "clips", name: "Clips", type: "clips",
          items: beats.map((b: any, i: number) => ({
            id: `c${i}`, label: `${b.source ?? "?"} · ${b.assetType ?? ""}`,
            start: Number(b.t0 ?? 0), end: Number(b.t1 ?? 0),
            url: b.url, kind: b.assetType === "photo" ? "photo" : "video",
            meta: {
              source: b.source, score: b.score, seen: b.seen, candidateId: b.candidateId,
              requestedSceneType: b.requestedSceneType, resolved: b.resolved, duration: b.duration,
            },
          })),
        };
        const tracks: TimelineTrack[] = [scriptTrack, clipTrack];
        if (base.voiceoverUrl) {
          tracks.push({
            id: "narration", name: "Narration", type: "audio",
            items: [{ id: "vo", label: "full_voiceover.mp3", start: 0, end: Number(prep?.full_voiceover_duration ?? 0), url: base.voiceoverUrl, kind: "audio" }],
          });
        }
        tracks.push({ id: "music", name: "Music", type: "music", items: [] });
        // Captions: word-level from prep sections when available
        const words: any[] = [];
        const sections = prep?.output?.sections ?? prep?.sections ?? [];
        for (const s of Array.isArray(sections) ? sections : []) {
          for (const w of s.words ?? []) words.push(w);
        }
        tracks.push({
          id: "captions", name: "Captions", type: "captions",
          items: words.slice(0, 1200).map((w: any, i: number) => ({
            id: `w${i}`, label: String(w.word ?? "").trim(),
            start: Number(w.start ?? 0), end: Number(w.end ?? 0), kind: "word",
          })),
        });
        base.tracks = tracks;
        base.duration = Number(prep?.full_voiceover_duration ?? 0) || Math.max(...beats.map((b: any) => Number(b.t1 ?? 0)));
        base.script = prep?.full_text ?? beats.map((b: any) => b.sentence).filter(Boolean).join(" ");
        base.timelineSource = "execution";
        if (result?.finalUrl) base.finalVideoUrl = result.finalUrl;
      }
    }
  }

  if (!base.tracks.length) {
    // Storage-only fallback: untimed clip list
    const clipItems = (groups.find((g) => g.name === "assets")?.items ?? []).map((a, i) => ({
      id: `c${i}`, label: a.key.split("/").pop() ?? "", start: -1, end: -1, url: a.url,
      kind: a.type === "image" ? ("photo" as const) : ("video" as const),
    }));
    base.tracks = [
      { id: "clips", name: "Clips", type: "clips", items: clipItems },
      { id: "narration", name: "Narration", type: "audio", items: base.voiceoverUrl ? [{ id: "vo", label: "full_voiceover.mp3", start: -1, end: -1, url: base.voiceoverUrl, kind: "audio" }] : [] },
    ];
  }
  return base;
}
