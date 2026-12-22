import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const channelId = searchParams.get("channelId");

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: memberships } = await supabase
      .from("channel_members")
      .select("channel_id")
      .eq("user_id", user.id);
    const ids = (memberships ?? []).map((m) => String((m as { channel_id: string }).channel_id));

    const [{ data: channels }, { data: messages }, { data: users }] = await Promise.all([
      ids.length > 0
        ? supabase
            .from("channels")
            .select("*")
            .in("id", ids)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      channelId
        ? supabase
            .from("channel_messages")
            .select("*")
            .eq("channel_id", channelId)
            .order("created_at", { ascending: true })
        : Promise.resolve({ data: [] }),
      supabase
        .from("users")
        .select("id, name, email")
        .neq("id", user.id)
        .order("name", { ascending: true }),
    ]);

    return NextResponse.json({
      channels: channels ?? [],
      messages: messages ?? [],
      users: users ?? [],
    });
  }

  const db = getDb();

  const channels = db
    .prepare(
      `SELECT c.* FROM channels c
       INNER JOIN channel_members m ON m.channel_id = c.id
       WHERE m.user_id = ?
       ORDER BY c.created_at DESC`
    )
    .all(user.id);

  const messages = channelId
    ? db
        .prepare(
          "SELECT * FROM channel_messages WHERE channel_id = ? ORDER BY created_at ASC"
        )
        .all(channelId)
    : [];

  const users = db
    .prepare("SELECT id, name, email FROM users WHERE id != ? ORDER BY name ASC")
    .all(user.id);

  return NextResponse.json({ channels, messages, users });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    action?: "create" | "join" | "message";
    name?: string;
    description?: string;
    inviteCode?: string;
    channelId?: string;
    content?: string;
    fileId?: string;
    memberIds?: string[];
    inviteEmails?: string[];
    allowMemberPost?: boolean;
  };

  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    if (body.action === "create") {
      const name = body.name?.trim();
      if (!name) return NextResponse.json({ error: "Nama channel wajib diisi" }, { status: 400 });

      const id = crypto.randomUUID();
      const inviteCode = crypto.randomBytes(3).toString("hex").toUpperCase();
      const { data: channel, error } = await supabase
        .from("channels")
        .insert({
          id,
          owner_id: user.id,
          name,
          description: body.description?.trim() || "Ruang berbagi file",
          invite_code: inviteCode,
          created_at: now,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      const memberIds = new Set<string>([user.id]);
      if (Array.isArray(body.memberIds)) {
        for (const mid of body.memberIds) {
          if (mid) memberIds.add(mid);
        }
      }
      if (Array.isArray(body.inviteEmails) && body.inviteEmails.length > 0) {
        const cleanEmails = body.inviteEmails
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean);
        if (cleanEmails.length > 0) {
          const { data: matched } = await supabase
            .from("users")
            .select("id, email");
          for (const u of matched ?? []) {
            if (cleanEmails.includes(String(u.email).toLowerCase())) {
              memberIds.add(String(u.id));
            }
          }
        }
      }
      await supabase.from("channel_members").upsert(
        Array.from(memberIds).map((uid) => ({
          channel_id: id,
          user_id: uid,
          joined_at: now,
        })),
        { onConflict: "channel_id,user_id" }
      );
      return NextResponse.json({ channel }, { status: 201 });
    }

    if (body.action === "join") {
      const code = body.inviteCode?.trim().toUpperCase();
      if (!code) return NextResponse.json({ error: "Kode undangan wajib diisi" }, { status: 400 });
      const { data: channel } = await supabase
        .from("channels")
        .select("*")
        .eq("invite_code", code)
        .maybeSingle();
      if (!channel) {
        return NextResponse.json({ error: "Channel dengan kode tersebut tidak ditemukan" }, { status: 404 });
      }
      await supabase.from("channel_members").upsert(
        { channel_id: channel.id, user_id: user.id, joined_at: now },
        { onConflict: "channel_id,user_id" }
      );
      return NextResponse.json({ channel });
    }

    if (body.action === "message") {
      if (!body.channelId || !body.content?.trim()) {
        return NextResponse.json({ error: "Pesan tidak boleh kosong" }, { status: 400 });
      }
      let fileName: string | null = null;
      let fileSize: number | null = null;
      if (body.fileId) {
        const { data: f } = await supabase
          .from("files")
          .select("name, size_bytes")
          .eq("id", body.fileId)
          .eq("user_id", user.id)
          .maybeSingle();
        if (f) {
          fileName = f.name;
          fileSize = f.size_bytes;
        }
      }
      const msgId = crypto.randomUUID();
      const { data: message, error } = await supabase
        .from("channel_messages")
        .insert({
          id: msgId,
          channel_id: body.channelId,
          user_id: user.id,
          user_name: user.name,
          user_avatar: user.avatar_url,
          content: body.content.trim(),
          file_id: body.fileId ?? null,
          file_name: fileName,
          file_size: fileSize,
          created_at: now,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ message }, { status: 201 });
    }
    return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
  }

  const db = getDb();

  if (body.action === "create") {
    const name = body.name?.trim();
    if (!name) return NextResponse.json({ error: "Nama channel wajib diisi" }, { status: 400 });

    const id = crypto.randomUUID();
    const inviteCode = crypto.randomBytes(3).toString("hex").toUpperCase();
    db.prepare(
      "INSERT INTO channels (id, owner_id, name, description, invite_code, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(id, user.id, name, body.description?.trim() || "Ruang berbagi file", inviteCode, now);
    db.prepare(
      "INSERT INTO channel_members (channel_id, user_id, joined_at) VALUES (?, ?, ?)"
    ).run(id, user.id, now);

    if (Array.isArray(body.memberIds)) {
      const insertMember = db.prepare(
        "INSERT OR IGNORE INTO channel_members (channel_id, user_id, joined_at) VALUES (?, ?, ?)"
      );
      for (const memberId of body.memberIds) {
        if (memberId && memberId !== user.id) {
          insertMember.run(id, memberId, now);
        }
      }
    }

    if (Array.isArray(body.inviteEmails)) {
      const findUser = db.prepare("SELECT id FROM users WHERE LOWER(email) = ?");
      const insertMember = db.prepare(
        "INSERT OR IGNORE INTO channel_members (channel_id, user_id, joined_at) VALUES (?, ?, ?)"
      );
      for (const rawEmail of body.inviteEmails) {
        const email = rawEmail.trim().toLowerCase();
        if (!email) continue;
        const found = findUser.get(email) as { id: string } | undefined;
        if (found && found.id !== user.id) {
          insertMember.run(id, found.id, now);
        }
      }
    }

    const channel = db.prepare("SELECT * FROM channels WHERE id = ?").get(id);
    return NextResponse.json({ channel }, { status: 201 });
  }

  if (body.action === "join") {
    const code = body.inviteCode?.trim().toUpperCase();
    if (!code) return NextResponse.json({ error: "Kode undangan wajib diisi" }, { status: 400 });

    const channel = db
      .prepare("SELECT * FROM channels WHERE invite_code = ?")
      .get(code) as { id: string } | undefined;
    if (!channel) {
      return NextResponse.json({ error: "Channel dengan kode tersebut tidak ditemukan" }, { status: 404 });
    }

    db.prepare(
      "INSERT OR IGNORE INTO channel_members (channel_id, user_id, joined_at) VALUES (?, ?, ?)"
    ).run(channel.id, user.id, now);

    return NextResponse.json({ channel });
  }

  if (body.action === "message") {
    if (!body.channelId || !body.content?.trim()) {
      return NextResponse.json({ error: "Pesan tidak boleh kosong" }, { status: 400 });
    }
    let fileName: string | null = null;
    let fileSize: number | null = null;
    if (body.fileId) {
      const f = db
        .prepare("SELECT name, size_bytes FROM files WHERE id = ? AND user_id = ?")
        .get(body.fileId, user.id) as { name: string; size_bytes: number } | undefined;
      if (f) {
        fileName = f.name;
        fileSize = f.size_bytes;
      }
    }

    const msgId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO channel_messages (id, channel_id, user_id, user_name, user_avatar, content, file_id, file_name, file_size, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      msgId,
      body.channelId,
      user.id,
      user.name,
      user.avatar_url,
      body.content.trim(),
      body.fileId ?? null,
      fileName,
      fileSize,
      now
    );

    const message = db.prepare("SELECT * FROM channel_messages WHERE id = ?").get(msgId);
    return NextResponse.json({ message }, { status: 201 });
  }

  return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
}
