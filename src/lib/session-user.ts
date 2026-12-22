import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { getDb, upsertGoogleUser, type DbUser } from "./db";

export async function getAuthenticatedUser(): Promise<DbUser | null> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return null;

  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email) as DbUser | undefined;

  if (existing) return existing;

  return upsertGoogleUser({
    email,
    name: session.user?.name ?? email.split("@")[0],
    avatarUrl: session.user?.image,
  });
}
