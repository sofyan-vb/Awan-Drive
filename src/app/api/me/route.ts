import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const [{ count: pendingTransfers }, { data: photoFiles }] = await Promise.all([
      supabase
        .from("transfers")
        .select("*", { count: "exact", head: true })
        .ilike("recipient_email", user.email)
        .eq("status", "pending"),
      supabase
        .from("files")
        .select("size_bytes")
        .eq("user_id", user.id)
        .eq("category", "photo")
        .eq("is_trashed", 0),
    ]);

    const photoBytes = (photoFiles ?? []).reduce(
      (sum, f) => sum + Number((f as { size_bytes: number }).size_bytes ?? 0),
      0
    );

    return NextResponse.json({
      authenticated: true,
      user,
      photoBytes,
      pendingTransfers: pendingTransfers ?? 0,
    });
  }

  const db = getDb();
  const pendingRow = db
    .prepare(
      "SELECT COUNT(*) AS count FROM transfers WHERE recipient_email = ? AND status = 'pending'"
    )
    .get(user.email) as { count: number };

  const photoRow = db
    .prepare(
      "SELECT COALESCE(SUM(size_bytes), 0) AS total FROM files WHERE user_id = ? AND category = 'photo' AND is_trashed = 0"
    )
    .get(user.id) as { total: number };

  return NextResponse.json({
    authenticated: true,
    user,
    photoBytes: Number(photoRow?.total ?? 0),
    pendingTransfers: Number(pendingRow?.count ?? 0),
  });
}
