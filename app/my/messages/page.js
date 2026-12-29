import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listInbox } from "@/app/lib/store";
import MessagesView from "./MessagesView";

export const metadata = {
  title: "Messages",
};

export default async function MessagesPage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");

  const inbox = listInbox(session.userData.id);

  return <MessagesView initialInbox={inbox} />;
}
