import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";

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

  const db = getDb();
  ensureTransfersSchema(db);
  const nowIso = new Date().toISOString();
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

  const db = getDb();
  ensureTransfersSchema(db);
  const file = db
    .prepare("SELECT * FROM files WHERE id = ? AND user_id = ?")
    .get(body.fileId, user.id) as { id: string; name: string; size_bytes: number } | undefined;

  if (!file) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const expiresAt =
    typeof body.expiresInHours === "number" && body.expiresInHours > 0
      ? new Date(Date.now() + body.expiresInHours * 3600 * 1000).toISOString()
      : null;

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
