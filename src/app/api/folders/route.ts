import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const trashed = searchParams.get("trashed") === "1" ? 1 : 0;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: rows } = await supabase
      .from("folders")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_trashed", trashed)
      .order("updated_at", { ascending: false });

    const folderIds = (rows ?? []).map((f) => String(f.id));
    const sharesMap = new Map<string, Array<Record<string, unknown>>>();
    if (folderIds.length > 0) {
      const { data: shareRows } = await supabase
        .from("folder_shares")
        .select("folder_id, users(id, name, email, avatar_url)")
        .in("folder_id", folderIds);
      for (const s of shareRows ?? []) {
        const fid = String((s as { folder_id: string }).folder_id);
        const u = (s as unknown as { users: Record<string, unknown> | null }).users;
        if (u) {
          const list = sharesMap.get(fid) ?? [];
          list.push(u);
          sharesMap.set(fid, list);
        }
      }
    }

    const folders = (rows ?? []).map((f) => ({
      ...f,
      shared_users: sharesMap.get(String(f.id)) ?? [],
    }));
    return NextResponse.json({ folders });
  }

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

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: folder, error } = await supabase
      .from("folders")
      .insert({
        id,
        user_id: user.id,
        parent_id: body.parentId ?? null,
        name,
        is_starred: 0,
        is_trashed: 0,
        shared_count: 1,
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ folder: { ...folder, shared_users: [] } }, { status: 201 });
  }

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

  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const updates: Record<string, unknown> = { updated_at: now };
    if (typeof body.is_starred === "boolean") updates.is_starred = body.is_starred ? 1 : 0;
    if (typeof body.is_trashed === "boolean") updates.is_trashed = body.is_trashed ? 1 : 0;
    if (body.name?.trim()) updates.name = body.name.trim();

    await supabase
      .from("folders")
      .update(updates)
      .eq("id", body.id)
      .eq("user_id", user.id);

    if (body.shareEmail?.trim()) {
      const { data: targetUser } = await supabase
        .from("users")
        .select("id")
        .ilike("email", body.shareEmail.trim())
        .maybeSingle();
      if (!targetUser) {
        return NextResponse.json(
          { error: "Pengguna dengan email tersebut belum terdaftar" },
          { status: 404 }
        );
      }
      if (targetUser.id !== user.id) {
        await supabase.from("folder_shares").upsert(
          { folder_id: body.id, user_id: targetUser.id, shared_at: now },
          { onConflict: "folder_id,user_id" }
        );
      }
    }
    if (body.unshareUserId) {
      await supabase
        .from("folder_shares")
        .delete()
        .eq("folder_id", body.id)
        .eq("user_id", body.unshareUserId);
    }

    const { data: folder } = await supabase
      .from("folders")
      .select("*")
      .eq("id", body.id)
      .eq("user_id", user.id)
      .maybeSingle();
    return NextResponse.json({ folder });
  }

  const db = getDb();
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

  if (isSupabaseConfigured()) {
    await getSupabaseAdmin()
      .from("folders")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  db.prepare("DELETE FROM folders WHERE id = ? AND user_id = ?").run(id, user.id);
  return NextResponse.json({ ok: true });
}
