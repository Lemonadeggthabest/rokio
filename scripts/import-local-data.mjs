// Copies the local Rokio database (data/db.json) and uploaded files
// (data/uploads) to the cloud Postgres database set in DATABASE_URL.
// Usage (from the project folder):
//   DATABASE_URL="postgresql://..." node scripts/import-local-data.mjs
// or with Bun:
//   "$FREEBUFF_BUN" scripts/import-local-data.mjs
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

function loadLocalEnv() {
  const envFile = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envFile)) return;
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key]) continue;
    let value = rawValue.trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

const TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  rbxm: "application/octet-stream",
  rbxmx: "application/xml",
};

loadLocalEnv();
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.error("Missing DATABASE_URL. Add it to .env.local or pass it in the command.");
  process.exit(1);
}

const sql = neon(url);
await sql`CREATE TABLE IF NOT EXISTS rokio_kv (id integer PRIMARY KEY, data jsonb NOT NULL)`;
await sql`CREATE TABLE IF NOT EXISTS rokio_files (
  name text PRIMARY KEY,
  content_base64 text NOT NULL,
  content_type text NOT NULL
)`;

const dbFile = path.join(process.cwd(), "data", "db.json");
if (fs.existsSync(dbFile)) {
  const db = JSON.parse(fs.readFileSync(dbFile, "utf8"));
  await sql`INSERT INTO rokio_kv (id, data) VALUES (1, ${JSON.stringify(db)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
  console.log(`Copied database: ${db.users?.length || 0} users, ${db.items?.length || 0} items.`);
} else {
  console.warn("No data/db.json found; skipped the database.");
}

const uploadDir = path.join(process.cwd(), "data", "uploads");
if (fs.existsSync(uploadDir)) {
  const files = fs.readdirSync(uploadDir).filter((name) => fs.statSync(path.join(uploadDir, name)).isFile());
  for (const name of files) {
    const buffer = fs.readFileSync(path.join(uploadDir, name));
    const ext = name.split(".").pop().toLowerCase();
    const type = TYPES[ext] || "application/octet-stream";
    await sql`INSERT INTO rokio_files (name, content_base64, content_type)
      VALUES (${name}, ${buffer.toString("base64")}, ${type})
      ON CONFLICT (name) DO UPDATE SET
        content_base64 = EXCLUDED.content_base64,
        content_type = EXCLUDED.content_type`;
  }
  console.log(`Copied ${files.length} uploaded files.`);
}

console.log("Done. The cloud database is ready.");
