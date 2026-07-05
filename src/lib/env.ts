function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  get n8nUrl() { return (process.env.N8N_API_URL || "https://n8n.n8n-omersahin.cfd").replace(/\/$/, ""); },
  get n8nKey() { return req("N8N_API_KEY"); },
  get nocodbUrl() { return (process.env.NOCODB_URL || "https://nocodb.n8n-omersahin.cfd").replace(/\/$/, ""); },
  get nocodbToken() { return req("NOCODB_API_KEY"); },
  get minioUrl() { return (process.env.MINIO_PUBLIC_URL || "https://minio-api.n8n-omersahin.cfd").replace(/\/$/, ""); },
  get remotionUrl() { return (process.env.REMOTION_URL || "https://remotion.n8n-omersahin.cfd").replace(/\/$/, ""); },
  get adminEmail() { return req("DASH_ADMIN_EMAIL"); },
  get adminPassword() { return req("DASH_ADMIN_PASSWORD"); },
  get sessionSecret() { return req("SESSION_SECRET"); },
  get dataDir() { return process.env.DATA_DIR || "./data"; },
};
