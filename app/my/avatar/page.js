import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPublicUser, listInventoryItems } from "@/app/lib/store";
import AvatarEditor from "./AvatarEditor";

export const metadata = {
  title: "Avatar",
};

export default async function AvatarPage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");

  const user = getPublicUser(session.userData.id);
  if (!user) redirect("/login");

  const inventory = listInventoryItems(user.id);

  return <AvatarEditor savedOutfit={user.avatarOutfit} inventory={inventory} />;
}
