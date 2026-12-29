import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

// Uploaded files (clothing images and .rbxm accessories). When DATABASE_URL
// is set (for example a free Neon Postgres database) the files are stored in
// the cloud database. Without it, files are kept in data/uploads for local
// development.

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const SAFE_NAME = /^[A-Za-z0-9._-]+$/;

const CONTENT_TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  rbxm: "application/octet-stream",
  rbxmx: "application/xml",
};

let sqlClient = null;
let tablePromise = null;

function getSql() {
  if (!sqlClient) sqlClient = neon(DATABASE_URL);
  return sqlClient;
}

async function ensureFilesTable() {
  if (!DATABASE_URL) return;
  if (!tablePromise) {
    tablePromise = (async () => {
      const sql = getSql();
      await sql`CREATE TABLE IF NOT EXISTS rokio_files (
        name text PRIMARY KEY,
        content_base64 text NOT NULL,
        content_type text NOT NULL
      )`;
    })().catch((error) => {
      tablePromise = null;
      throw error;
    });
  }
  await tablePromise;
}

export function uploadContentType(name) {
  const ext = String(name || "").split(".").pop().toLowerCase();
  return CONTENT_TYPES[ext] || "application/octet-stream";
}

export async function saveUploadFile(name, buffer) {
  if (!SAFE_NAME.test(String(name || ""))) throw new Error("Invalid file name");
  const contentType = uploadContentType(name);
  if (DATABASE_URL) {
    await ensureFilesTable();
    const sql = getSql();
    const base64 = Buffer.from(buffer).toString("base64");
    await sql`INSERT INTO rokio_files (name, content_base64, content_type)
      VALUES (${name}, ${base64}, ${contentType})
      ON CONFLICT (name) DO UPDATE SET
        content_base64 = EXCLUDED.content_base64,
        content_type = EXCLUDED.content_type`;
    return;
  }
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buffer);
}

export async function readUploadFile(name) {
  if (!name || !SAFE_NAME.test(String(name)) || String(name).includes("..")) return null;
  if (DATABASE_URL) {
    await ensureFilesTable();
    const sql = getSql();
    const rows = await sql`SELECT content_base64 FROM rokio_files WHERE name = ${name} LIMIT 1`;
    if (!rows[0]?.content_base64) return null;
    return Buffer.from(rows[0].content_base64, "base64");
  }
  const fullPath = path.join(UPLOAD_DIR, name);
  if (!fullPath.startsWith(UPLOAD_DIR) || !fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath);
}

export async function deleteUploadFile(name) {
  if (!name || !SAFE_NAME.test(String(name)) || String(name).includes("..")) return;
  if (DATABASE_URL) {
    await ensureFilesTable();
    const sql = getSql();
    await sql`DELETE FROM rokio_files WHERE name = ${name}`;
    return;
  }
  try {
    fs.unlinkSync(path.join(UPLOAD_DIR, name));
  } catch {
    // file may not exist anymore
  }
}
