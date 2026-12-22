import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb, UPLOAD_DIR } from "@/lib/db";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const file = getDb()
    .prepare("SELECT * FROM files WHERE id = ? AND user_id = ?")
    .get(id, user.id) as
    | { name: string; mime_type: string; storage_path: string | null }
    | undefined;

  if (!file || !file.storage_path) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }

  const fullPath = path.join(UPLOAD_DIR, file.storage_path);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Berkas fisik tidak ditemukan" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const isInline = searchParams.get("inline") === "1";
  const buffer = fs.readFileSync(fullPath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": file.mime_type || "application/octet-stream",
      "Content-Disposition": `${isInline ? "inline" : "attachment"}; filename="${encodeURIComponent(file.name)}"`,
    },
  });
}
