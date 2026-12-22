import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb, UPLOAD_DIR } from "@/lib/db";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  SUPABASE_BUCKET,
} from "@/lib/supabase-admin";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const file = isSupabaseConfigured()
    ? ((
        await getSupabaseAdmin()
          .from("files")
          .select("*")
          .eq("id", id)
          .eq("user_id", user.id)
          .maybeSingle()
      ).data as
        | {
            name: string;
            mime_type: string;
            storage_path: string | null;
          }
        | null)
    : (getDb()
        .prepare("SELECT * FROM files WHERE id = ? AND user_id = ?")
        .get(id, user.id) as
        | {
            name: string;
            mime_type: string;
            storage_path: string | null;
          }
        | undefined);

  if (!file) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const isInline = searchParams.get("inline") === "1";
  const headers = {
    "Content-Type": file.mime_type || "application/octet-stream",
    "Content-Disposition": `${isInline ? "inline" : "attachment"}; filename="${encodeURIComponent(file.name)}"`,
  };

  if (isSupabaseConfigured() && file.storage_path) {
    const { data, error } = await getSupabaseAdmin()
      .storage.from(SUPABASE_BUCKET)
      .download(file.storage_path);
    if (error || !data) {
      return NextResponse.json({ error: "Berkas fisik tidak ditemukan" }, { status: 404 });
    }
    const arrayBuf = await data.arrayBuffer();
    return new NextResponse(arrayBuf, { headers });
  }

  if (!file.storage_path) {
    return NextResponse.json({ error: "Berkas fisik tidak ditemukan" }, { status: 404 });
  }

  const fullPath = path.join(UPLOAD_DIR, file.storage_path);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Berkas fisik tidak ditemukan" }, { status: 404 });
  }

  const buffer = fs.readFileSync(fullPath);
  return new NextResponse(buffer, { headers });
}
