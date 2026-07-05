export type SourceId = "real" | "povguy" | "pasttense";

export type ProjectSummary = {
  source: SourceId;
  id: string;
  title: string;
  status: string;
  createdAt: string;
  outputType: string;
  thumbnailUrl?: string;
  finalVideoUrl?: string;
  workflowName?: string;
  executionId?: number;
  assetCount?: number;
};

export type TimelineItem = {
  id: string;
  label: string;
  start: number; // seconds, -1 = untimed
  end: number;
  url?: string;
  kind?: "video" | "photo" | "image" | "audio" | "text" | "word";
  meta?: Record<string, unknown>;
};

export type TimelineTrack = {
  id: string;
  name: string;
  type: "script" | "clips" | "audio" | "music" | "captions" | "overlays";
  items: TimelineItem[];
};

export type AssetItem = { key: string; url: string; type: "video" | "image" | "audio" | "other"; size?: number };
export type AssetGroup = { name: string; items: AssetItem[] };

export type ProjectDetail = ProjectSummary & {
  duration?: number;
  voiceoverUrl?: string;
  tracks: TimelineTrack[];
  assets: AssetGroup[];
  script?: string;
  timelineSource: "execution" | "storage-only";
};

export function assetTypeOf(key: string): AssetItem["type"] {
  const k = key.toLowerCase();
  if (/\.(mp4|mov|webm)$/.test(k)) return "video";
  if (/\.(png|jpg|jpeg|webp|gif)$/.test(k)) return "image";
  if (/\.(mp3|wav|m4a|aac)$/.test(k)) return "audio";
  return "other";
}
