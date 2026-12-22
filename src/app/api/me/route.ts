import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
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
