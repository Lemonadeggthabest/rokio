import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPublicUser, listCommunities, listItems, listPublicUsers } from "@/app/lib/store";
import AdminPanel from "./AdminPanel";

export const metadata = {
  title: "Admin",
};

export default async function AdminPage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");
  const actor = getPublicUser(session.userData.id);
  if (!actor) redirect("/login");

  const canAccess = actor.isAdmin || actor.isStaff || actor.isAssetModerator;
  if (!canAccess) redirect("/home");

  const users = listPublicUsers().filter((user) => user.id !== actor.id);
  const communities = listCommunities();
  const items = listItems();

  return (
    <AdminPanel
      actor={{
        id: actor.id,
        username: actor.username,
        isAdmin: Boolean(actor.isAdmin),
        isStaff: Boolean(actor.isStaff),
        isAssetModerator: Boolean(actor.isAssetModerator),
      }}
      users={users}
      communities={communities}
      items={items}
    />
  );
}
