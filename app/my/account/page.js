import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPublicUser } from "@/app/lib/store";
import AccountSettings from "./AccountSettings";

export const metadata = {
  title: "Settings",
};

export default async function AccountSettingsPage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");

  const user = getPublicUser(session.userData.id);
  if (!user) redirect("/login");

  return <AccountSettings user={user} />;
}
