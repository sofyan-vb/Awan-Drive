import { NextResponse } from "next/server";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb, recalcUserUsage, UPLOAD_DIR } from "@/lib/db";
import { detectCategory } from "@/lib/format";
import {
  ensureStorageBucket,
  getSupabaseAdmin,
  isSupabaseConfigured,
  SUPABASE_BUCKET,
} from "@/lib/supabase-admin";
import { recalcUserUsageAsync } from "@/lib/store";

async function persistUploadedFile(params: {
  id: string;
  userId: string;
  folderId: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storedFileName: string;
  fullPath: string;
}) {
  const category = detectCategory(params.mimeType, params.fileName);
  const now = new Date().toISOString();
  const shareToken = crypto.randomBytes(8).toString("hex");

  if (isSupabaseConfigured()) {
    await ensureStorageBucket();
    const supabase = getSupabaseAdmin();
    const objectKey = `${params.userId}/${params.storedFileName}`;
    const fileBuffer = fs.readFileSync(params.fullPath);

    const { error: uploadErr } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(objectKey, fileBuffer, {
        contentType: params.mimeType || "application/octet-stream",
        upsert: true,
      });

    if (uploadErr) {
      throw new Error(`Supabase Storage upload failed: ${uploadErr.message}`);
    }

    if (fs.existsSync(params.fullPath)) {
      fs.unlinkSync(params.fullPath);
    }

    const { data: inserted, error: dbErr } = await supabase
      .from("files")
      .insert({
        id: params.id,
        user_id: params.userId,
        folder_id: params.folderId,
        name: params.fileName,
        mime_type: params.mimeType,
        size_bytes: params.sizeBytes,
        storage_path: objectKey,
        category,
        is_starred: 0,
        is_trashed: 0,
        is_lossless: category === "photo" ? 1 : 0,
        share_token: shareToken,
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (dbErr) throw new Error(dbErr.message);
    await recalcUserUsageAsync(params.userId);
    return inserted;
  }

  const db = getDb();
  db.prepare(
    `INSERT INTO files (id, user_id, folder_id, name, mime_type, size_bytes, storage_path, category, is_starred, is_trashed, is_lossless, share_token, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`
  ).run(
    params.id,
    params.userId,
    params.folderId,
    params.fileName,
    params.mimeType,
    params.sizeBytes,
    params.storedFileName,
    category,
    category === "photo" ? 1 : 0,
    shareToken,
    now,
    now
  );

  recalcUserUsage(params.userId);
  return db.prepare("SELECT * FROM files WHERE id = ?").get(params.id);
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") ?? "all";
  const folderId = searchParams.get("folderId");
  const q = searchParams.get("q")?.trim().toLowerCase();

  let rows: Array<Record<string, unknown>>;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabaseAdmin()
      .from("files")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    rows = (data ?? []) as Array<Record<string, unknown>>;
  } else {
    const db = getDb();
    rows = db
      .prepare("SELECT * FROM files WHERE user_id = ? ORDER BY updated_at DESC")
      .all(user.id) as Array<Record<string, unknown>>;
  }

  if (scope === "trash") {
    rows = rows.filter((f) => f.is_trashed === 1);
  } else {
    rows = rows.filter((f) => f.is_trashed === 0);
    if (scope === "photos") rows = rows.filter((f) => f.category === "photo");
    if (scope === "starred") rows = rows.filter((f) => f.is_starred === 1);
    if (scope === "recent") rows = rows.slice(0, 20);
  }

  if (folderId) {
    rows = rows.filter((f) => f.folder_id === folderId);
  }
  if (q) {
    rows = rows.filter((f) => String(f.name).toLowerCase().includes(q));
  }

  return NextResponse.json({ files: rows });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const uploaded = formData.get("file");
  const folderId = formData.get("folderId")?.toString() || null;
  const uploadId = formData.get("uploadId")?.toString() || "";
  const chunkIndexRaw = formData.get("chunkIndex")?.toString();
  const totalChunksRaw = formData.get("totalChunks")?.toString();
  const originalName = formData.get("fileName")?.toString();
  const originalMime = formData.get("mimeType")?.toString();

  if (!(uploaded instanceof File)) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const bytes = Buffer.from(await uploaded.arrayBuffer());
  const fileName = originalName || uploaded.name;
  const mimeType = originalMime || uploaded.type || "application/octet-stream";

  if (uploadId && chunkIndexRaw !== undefined && totalChunksRaw !== undefined) {
    const chunkIndex = Number(chunkIndexRaw);
    const totalChunks = Number(totalChunksRaw);
    const safeUploadId = uploadId.replace(/[^\w-]/g, "");
    const partPath = path.join(UPLOAD_DIR, `tmp-${user.id}-${safeUploadId}.part`);

    if (chunkIndex === 0) {
      fs.writeFileSync(partPath, bytes);
    } else {
      if (!fs.existsSync(partPath)) {
        return NextResponse.json(
          { error: "Potongan file sebelumnya tidak ditemukan, silakan unggah ulang" },
          { status: 400 }
        );
      }
      fs.appendFileSync(partPath, bytes);
    }

    if (chunkIndex < totalChunks - 1) {
      return NextResponse.json({ ok: true, chunkIndex, totalChunks });
    }

    if (!fs.existsSync(partPath)) {
      return NextResponse.json(
        { error: "File sementara tidak ditemukan saat penggabungan" },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const safeName = fileName.replace(/[^\w.\- ()]/g, "_");
    const storedFileName = `${id}-${safeName}`;
    const fullPath = path.join(UPLOAD_DIR, storedFileName);
    fs.renameSync(partPath, fullPath);
    const totalSize = fs.statSync(fullPath).size;

    const file = await persistUploadedFile({
      id,
      userId: user.id,
      folderId,
      fileName,
      mimeType,
      sizeBytes: totalSize,
      storedFileName,
      fullPath,
    });
    return NextResponse.json({ file }, { status: 201 });
  }

  const id = crypto.randomUUID();
  const safeName = fileName.replace(/[^\w.\- ()]/g, "_");
  const storedFileName = `${id}-${safeName}`;
  const fullPath = path.join(UPLOAD_DIR, storedFileName);
  fs.writeFileSync(fullPath, bytes);

  const file = await persistUploadedFile({
    id,
    userId: user.id,
    folderId,
    fileName,
    mimeType,
    sizeBytes: bytes.length,
    storedFileName,
    fullPath,
  });
  return NextResponse.json({ file }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    id?: string;
    is_starred?: boolean;
    is_trashed?: boolean;
    name?: string;
    folder_id?: string | null;
  };
  if (!body.id) return NextResponse.json({ error: "ID file wajib diisi" }, { status: 400 });

  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const updates: Record<string, unknown> = { updated_at: now };
    if (typeof body.is_starred === "boolean") updates.is_starred = body.is_starred ? 1 : 0;
    if (typeof body.is_trashed === "boolean") updates.is_trashed = body.is_trashed ? 1 : 0;
    if (body.name?.trim()) updates.name = body.name.trim();
    if (body.folder_id !== undefined) updates.folder_id = body.folder_id || null;

    const { data: file } = await supabase
      .from("files")
      .update(updates)
      .eq("id", body.id)
      .eq("user_id", user.id)
      .select("*")
      .maybeSingle();

    if (typeof body.is_trashed === "boolean") {
      await recalcUserUsageAsync(user.id);
    }
    return NextResponse.json({ file });
  }

  const db = getDb();
  if (typeof body.is_starred === "boolean") {
    db.prepare(
      "UPDATE files SET is_starred = ?, updated_at = ? WHERE id = ? AND user_id = ?"
    ).run(body.is_starred ? 1 : 0, now, body.id, user.id);
  }
  if (typeof body.is_trashed === "boolean") {
    db.prepare(
      "UPDATE files SET is_trashed = ?, updated_at = ? WHERE id = ? AND user_id = ?"
    ).run(body.is_trashed ? 1 : 0, now, body.id, user.id);
    recalcUserUsage(user.id);
  }
  if (body.name?.trim()) {
    db.prepare(
      "UPDATE files SET name = ?, updated_at = ? WHERE id = ? AND user_id = ?"
    ).run(body.name.trim(), now, body.id, user.id);
  }
  if (body.folder_id !== undefined) {
    db.prepare(
      "UPDATE files SET folder_id = ?, updated_at = ? WHERE id = ? AND user_id = ?"
    ).run(body.folder_id || null, now, body.id, user.id);
  }

  const file = db
    .prepare("SELECT * FROM files WHERE id = ? AND user_id = ?")
    .get(body.id, user.id);
  return NextResponse.json({ file });
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID file diperlukan" }, { status: 400 });

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: file } = await supabase
      .from("files")
      .select("storage_path")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!file) return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });

    if (file.storage_path) {
      await supabase.storage.from(SUPABASE_BUCKET).remove([file.storage_path]);
    }
    await supabase.from("files").delete().eq("id", id).eq("user_id", user.id);
    await recalcUserUsageAsync(user.id);
    return NextResponse.json({ deleted: true });
  }

  const db = getDb();
  const file = db
    .prepare("SELECT * FROM files WHERE id = ? AND user_id = ?")
    .get(id, user.id) as { storage_path?: string } | undefined;

  if (!file) return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });

  if (file.storage_path) {
    const target = path.join(UPLOAD_DIR, file.storage_path);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
  }

  db.prepare("DELETE FROM files WHERE id = ? AND user_id = ?").run(id, user.id);
  recalcUserUsage(user.id);
  return NextResponse.json({ deleted: true });
}
