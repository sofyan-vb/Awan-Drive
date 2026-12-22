import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/session-user";
import { DriveApp } from "@/components/DriveApp";
import { AccessPendingClient } from "@/components/AccessPendingClient";

export default async function HomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const status = user.access_status ?? "approved";
  if (user.role !== "admin" && status !== "approved") {
    return (
      <AccessPendingClient
        email={user.email}
        name={user.name}
        status={status === "rejected" ? "rejected" : "pending"}
      />
    );
  }

  return <DriveApp initialTab="drive" />;
}
