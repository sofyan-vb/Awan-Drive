import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { APP_CONFIG } from "./config";
import { sendAccessRequestNotification } from "./mailer";

const BASE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "awandrive")
  : process.cwd();

const DATA_DIR = path.join(BASE_DIR, "data");
export const UPLOAD_DIR = path.join(BASE_DIR, "uploads");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, "awandrive.db");

declare global {
  // eslint-disable-next-line no-var
  var __awandriveDb: DatabaseSync | undefined;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      avatar_url TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      quota_bytes INTEGER NOT NULL DEFAULT ${APP_CONFIG.defaultQuotaBytes},
      used_bytes INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      parent_id TEXT,
      name TEXT NOT NULL,
      is_starred INTEGER NOT NULL DEFAULT 0,
      is_trashed INTEGER NOT NULL DEFAULT 0,
      shared_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      folder_id TEXT,
      name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      storage_path TEXT,
      category TEXT NOT NULL DEFAULT 'other',
      is_starred INTEGER NOT NULL DEFAULT 0,
      is_trashed INTEGER NOT NULL DEFAULT 0,
      is_lossless INTEGER NOT NULL DEFAULT 0,
      share_token TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS channels (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      invite_code TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS channel_members (
      channel_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      joined_at TEXT NOT NULL,
      PRIMARY KEY (channel_id, user_id),
      FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS channel_messages (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      user_avatar TEXT,
      content TEXT NOT NULL,
      file_id TEXT,
      file_name TEXT,
      file_size INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      sender_email TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      file_id TEXT,
      file_name TEXT NOT NULL,
      file_size INTEGER NOT NULL DEFAULT 0,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS folder_shares (
      folder_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      shared_at TEXT NOT NULL,
      PRIMARY KEY (folder_id, user_id),
      FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  try {
    db.exec("ALTER TABLE transfers ADD COLUMN expires_at TEXT;");
  } catch {
    // Column already exists on newer databases
  }
  try {
    db.exec("ALTER TABLE users ADD COLUMN access_status TEXT NOT NULL DEFAULT 'approved';");
  } catch {
    // Column already exists on newer databases
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__awandriveDb) {
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    globalThis.__awandriveDb = db;
  }
  return globalThis.__awandriveDb;
}

export interface DbUser {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  role: string;
  access_status?: "pending" | "approved" | "rejected";
  quota_bytes: number;
  used_bytes: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export function upsertGoogleUser(params: {
  email: string;
  name: string;
  avatarUrl?: string | null;
}): DbUser {
  const db = getDb();
  const now = new Date().toISOString();
  const existing = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(params.email) as DbUser | undefined;

  if (existing) {
    const isAdmin = existing.email.toLowerCase() === (process.env.ADMIN_EMAIL || "sofyanvabregas@gmail.com").toLowerCase();
    db.prepare(
      "UPDATE users SET name = ?, avatar_url = ?, role = ?, access_status = ?, updated_at = ? WHERE id = ?"
    ).run(
      params.name,
      params.avatarUrl ?? existing.avatar_url,
      isAdmin ? "admin" : existing.role,
      isAdmin ? "approved" : (existing.access_status ?? "approved"),
      now,
      existing.id
    );
    return db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(existing.id) as unknown as DbUser;
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "sofyanvabregas@gmail.com").toLowerCase();
  const isAdmin = params.email.toLowerCase() === adminEmail;
  const userId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO users (id, email, name, avatar_url, role, access_status, quota_bytes, used_bytes, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`
  ).run(
    userId,
    params.email,
    params.name,
    params.avatarUrl ?? null,
    isAdmin ? "admin" : "user",
    isAdmin ? "approved" : "pending",
    APP_CONFIG.defaultQuotaBytes,
    now,
    now
  );

  // Seed default folders for a welcoming first-time Drive experience
  const starterFolders = [
    { name: "Berkas Desain", shared: 5 },
    { name: "Foto Google", shared: 3 },
    { name: "Materi Pelatihan", shared: 4 },
  ];
  const insertFolder = db.prepare(
    `INSERT INTO folders (id, user_id, parent_id, name, is_starred, is_trashed, shared_count, created_at, updated_at)
     VALUES (?, ?, NULL, ?, 0, 0, ?, ?, ?)`
  );
  for (const folder of starterFolders) {
    insertFolder.run(crypto.randomUUID(), userId, folder.name, folder.shared, now, now);
  }

  if (!isAdmin) {
    void sendAccessRequestNotification({
      requesterEmail: params.email,
      requesterName: params.name,
    });
  }

  return db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(userId) as unknown as DbUser;
}

export function recalcUserUsage(userId: string): number {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT COALESCE(SUM(size_bytes), 0) AS total FROM files WHERE user_id = ? AND is_trashed = 0"
    )
    .get(userId) as { total: number };
  const total = Number(row?.total ?? 0);
  db.prepare("UPDATE users SET used_bytes = ?, updated_at = ? WHERE id = ?").run(
    total,
    new Date().toISOString(),
    userId
  );
  return total;
}
