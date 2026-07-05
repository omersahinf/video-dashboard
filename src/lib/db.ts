import Database from "better-sqlite3";
import { mkdirSync } from "fs";
import { join } from "path";
import { env } from "./env";
import { SEED_SKILLS } from "./seeds";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;
  mkdirSync(env.dataDir, { recursive: true });
  db = new Database(join(env.dataDir, "app.db"));
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'preset',
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      payload TEXT NOT NULL DEFAULT '{}',
      source_ref TEXT NOT NULL DEFAULT '',
      preview_url TEXT NOT NULL DEFAULT '',
      is_seed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS flags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_ref TEXT NOT NULL,
      asset_ref TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  seedIfNeeded(db);
  return db;
}

function seedIfNeeded(d: Database.Database) {
  const done = d.prepare("SELECT value FROM settings WHERE key='seeded_v1'").get() as { value: string } | undefined;
  if (done) return;
  const ins = d.prepare(
    "INSERT INTO skills (category, kind, title, description, payload, source_ref, preview_url, is_seed) VALUES (?,?,?,?,?,?,?,1)"
  );
  const tx = d.transaction(() => {
    for (const s of SEED_SKILLS) {
      ins.run(s.category, s.kind, s.title, s.description, JSON.stringify(s.payload ?? {}), s.sourceRef ?? "", s.previewUrl ?? "");
    }
    d.prepare("INSERT INTO settings (key, value) VALUES ('seeded_v1', datetime('now'))").run();
  });
  tx();
}
