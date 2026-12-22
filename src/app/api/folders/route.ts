import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const trashed = searchParams.get("trashed") === "1" ? 1 : 0;

  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS folder_shares (
      folder_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      shared_at TEXT NOT NULL,
      PRIMARY KEY (folder_id, user_id),
      FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
  const rows = db
    .prepare(
      "SELECT * FROM folders WHERE user_id = ? AND is_trashed = ? ORDER BY updated_at DESC"
    )
    .all(user.id, trashed) as Array<Record<string, unknown>>;

  const getSharedUsers = db.prepare(
    `SELECT u.id, u.name, u.email, u.avatar_url
     FROM folder_shares fs
     INNER JOIN users u ON u.id = fs.user_id
     WHERE fs.folder_id = ?
     ORDER BY fs.shared_at ASC`
  );

  const folders = rows.map((f) => ({
    ...f,
    shared_users: getSharedUsers.all(String(f.id)),
  }));

  return NextResponse.json({ folders });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as { name?: string; parentId?: string | null };
  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Nama folder wajib diisi" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  getDb()
    .prepare(
      `INSERT INTO folders (id, user_id, parent_id, name, is_starred, is_trashed, shared_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, 0, 1, ?, ?)`
    )
    .run(id, user.id, body.parentId ?? null, name, now, now);

  const folder = getDb().prepare("SELECT * FROM folders WHERE id = ?").get(id);
  return NextResponse.json({ folder }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    id?: string;
    is_starred?: boolean;
    is_trashed?: boolean;
    name?: string;
    shareEmail?: string;
    unshareUserId?: string;
  };
  if (!body.id) {
    return NextResponse.json({ error: "ID folder diperlukan" }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();
  if (typeof body.is_starred === "boolean") {
    db.prepare(
      "UPDATE folders SET is_starred = ?, updated_at = ? WHERE id = ? AND user_id = ?"
    ).run(body.is_starred ? 1 : 0, now, body.id, user.id);
  }
  if (typeof body.is_trashed === "boolean") {
    db.prepare(
      "UPDATE folders SET is_trashed = ?, updated_at = ? WHERE id = ? AND user_id = ?"
    ).run(body.is_trashed ? 1 : 0, now, body.id, user.id);
  }
  if (body.name?.trim()) {
    db.prepare(
      "UPDATE folders SET name = ?, updated_at = ? WHERE id = ? AND user_id = ?"
    ).run(body.name.trim(), now, body.id, user.id);
  }
  if (body.shareEmail?.trim()) {
    const targetEmail = body.shareEmail.trim().toLowerCase();
    const targetUser = db
      .prepare("SELECT id FROM users WHERE LOWER(email) = ?")
      .get(targetEmail) as { id: string } | undefined;
    if (!targetUser) {
      return NextResponse.json(
        { error: "Pengguna dengan email tersebut belum terdaftar" },
        { status: 404 }
      );
    }
    if (targetUser.id !== user.id) {
      db.prepare(
        "INSERT OR IGNORE INTO folder_shares (folder_id, user_id, shared_at) VALUES (?, ?, ?)"
      ).run(body.id, targetUser.id, now);
    }
  }
  if (body.unshareUserId) {
    db.prepare(
      "DELETE FROM folder_shares WHERE folder_id = ? AND user_id = ?"
    ).run(body.id, body.unshareUserId);
  }

  const folder = db
    .prepare("SELECT * FROM folders WHERE id = ? AND user_id = ?")
    .get(body.id, user.id);
  return NextResponse.json({ folder });
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID folder diperlukan" }, { status: 400 });
  }

  const db = getDb();
  db.prepare("DELETE FROM folders WHERE id = ? AND user_id = ?").run(id, user.id);
  return NextResponse.json({ ok: true });
}
