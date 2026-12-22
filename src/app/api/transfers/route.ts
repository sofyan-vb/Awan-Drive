import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

function ensureTransfersSchema(db: ReturnType<typeof getDb>) {
  try {
    db.exec("ALTER TABLE transfers ADD COLUMN expires_at TEXT;");
  } catch {
    // Column already exists
  }
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const nowIso = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    await supabase
      .from("transfers")
      .update({ status: "expired" })
      .eq("status", "pending")
      .not("expires_at", "is", null)
      .lt("expires_at", nowIso);

    const [{ data: incoming }, { data: outgoing }] = await Promise.all([
      supabase
        .from("transfers")
        .select("*")
        .ilike("recipient_email", user.email)
        .order("created_at", { ascending: false }),
      supabase
        .from("transfers")
        .select("*")
        .eq("sender_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    return NextResponse.json({ incoming: incoming ?? [], outgoing: outgoing ?? [] });
  }

  const db = getDb();
  ensureTransfersSchema(db);
  db.prepare(
    "UPDATE transfers SET status = 'expired' WHERE status = 'pending' AND expires_at IS NOT NULL AND expires_at < ?"
  ).run(nowIso);

  const incoming = db
    .prepare("SELECT * FROM transfers WHERE recipient_email = ? ORDER BY created_at DESC")
    .all(user.email);
  const outgoing = db
    .prepare("SELECT * FROM transfers WHERE sender_id = ? ORDER BY created_at DESC")
    .all(user.id);

  return NextResponse.json({ incoming, outgoing });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    recipientEmail?: string;
    fileId?: string;
    note?: string;
    expiresInHours?: number | null;
  };
  const recipientEmail = body.recipientEmail?.trim().toLowerCase();
  if (!recipientEmail || !body.fileId) {
    return NextResponse.json(
      { error: "Email penerima dan file wajib dipilih" },
      { status: 400 }
    );
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const expiresAt =
    typeof body.expiresInHours === "number" && body.expiresInHours > 0
      ? new Date(Date.now() + body.expiresInHours * 3600 * 1000).toISOString()
      : null;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: file } = await supabase
      .from("files")
      .select("id, name, size_bytes")
      .eq("id", body.fileId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!file) {
      return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
    }
    const { data: transfer, error } = await supabase
      .from("transfers")
      .insert({
        id,
        sender_id: user.id,
        sender_email: user.email,
        recipient_email: recipientEmail,
        file_id: file.id,
        file_name: file.name,
        file_size: file.size_bytes,
        note: body.note?.trim() ?? "",
        status: "pending",
        expires_at: expiresAt,
        created_at: now,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ transfer }, { status: 201 });
  }

  const db = getDb();
  ensureTransfersSchema(db);
  const file = db
    .prepare("SELECT * FROM files WHERE id = ? AND user_id = ?")
    .get(body.fileId, user.id) as { id: string; name: string; size_bytes: number } | undefined;

  if (!file) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }

  db.prepare(
    `INSERT INTO transfers (id, sender_id, sender_email, recipient_email, file_id, file_name, file_size, note, status, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
  ).run(
    id,
    user.id,
    user.email,
    recipientEmail,
    file.id,
    file.name,
    file.size_bytes,
    body.note?.trim() ?? "",
    expiresAt,
    now
  );

  const transfer = db.prepare("SELECT * FROM transfers WHERE id = ?").get(id);
  return NextResponse.json({ transfer }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as { id?: string; status?: "accepted" | "declined" };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from("transfers")
      .select("expires_at")
      .eq("id", body.id)
      .ilike("recipient_email", user.email)
      .maybeSingle();

    if (existing?.expires_at && existing.expires_at < new Date().toISOString()) {
      await supabase
        .from("transfers")
        .update({ status: "expired" })
        .eq("id", body.id);
      return NextResponse.json({ error: "Kiriman sudah kedaluwarsa" }, { status: 400 });
    }

    await supabase
      .from("transfers")
      .update({ status: body.status })
      .eq("id", body.id)
      .ilike("recipient_email", user.email);
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT expires_at FROM transfers WHERE id = ? AND recipient_email = ?")
    .get(body.id, user.email) as { expires_at: string | null } | undefined;

  if (existing?.expires_at && existing.expires_at < new Date().toISOString()) {
    db.prepare("UPDATE transfers SET status = 'expired' WHERE id = ?").run(body.id);
    return NextResponse.json({ error: "Kiriman sudah kedaluwarsa" }, { status: 400 });
  }

  db.prepare("UPDATE transfers SET status = ? WHERE id = ? AND recipient_email = ?")
    .run(body.status, body.id, user.email);

  return NextResponse.json({ ok: true });
}
