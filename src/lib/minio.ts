import { env } from "./env";

export type MinioObject = { key: string; size: number; lastModified: string };
export type MinioListing = { prefixes: string[]; objects: MinioObject[]; truncated: boolean };

/** Anonymous ListObjectsV2 against the public-read MinIO buckets. */
export async function listObjects(bucket: string, prefix = "", delimiter = "/", maxKeys = 1000): Promise<MinioListing> {
  const params = new URLSearchParams({ "list-type": "2", "max-keys": String(maxKeys) });
  if (prefix) params.set("prefix", prefix);
  if (delimiter) params.set("delimiter", delimiter);
  const res = await fetch(`${env.minioUrl}/${bucket}/?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`MinIO list ${bucket}/${prefix} -> HTTP ${res.status}`);
  const xml = await res.text();
  const prefixes = [...xml.matchAll(/<Prefix>([^<]*)<\/Prefix>/g)].map((m) => decodeXml(m[1])).filter((p) => p && p !== prefix);
  const objects: MinioObject[] = [...xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)].map((m) => {
    const c = m[1];
    return {
      key: decodeXml(c.match(/<Key>([^<]+)<\/Key>/)?.[1] ?? ""),
      size: Number(c.match(/<Size>(\d+)<\/Size>/)?.[1] ?? 0),
      lastModified: c.match(/<LastModified>([^<]+)<\/LastModified>/)?.[1] ?? "",
    };
  });
  return { prefixes: [...new Set(prefixes)], objects, truncated: xml.includes("<IsTruncated>true") };
}

/** List all objects under a prefix (no delimiter), paging up to a cap. */
export async function listAllObjects(bucket: string, prefix: string, cap = 2000): Promise<MinioObject[]> {
  const out: MinioObject[] = [];
  let token = "";
  while (out.length < cap) {
    const params = new URLSearchParams({ "list-type": "2", "max-keys": "1000", prefix });
    if (token) params.set("continuation-token", token);
    const res = await fetch(`${env.minioUrl}/${bucket}/?${params}`, { cache: "no-store" });
    if (!res.ok) break;
    const xml = await res.text();
    for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const c = m[1];
      out.push({
        key: decodeXml(c.match(/<Key>([^<]+)<\/Key>/)?.[1] ?? ""),
        size: Number(c.match(/<Size>(\d+)<\/Size>/)?.[1] ?? 0),
        lastModified: c.match(/<LastModified>([^<]+)<\/LastModified>/)?.[1] ?? "",
      });
    }
    const t = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/)?.[1];
    if (!t || !xml.includes("<IsTruncated>true")) break;
    token = t;
  }
  return out;
}

export function objectUrl(bucket: string, key: string): string {
  return `${env.minioUrl}/${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

function decodeXml(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#x([0-9A-Fa-f]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
}
