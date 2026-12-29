import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDailyRobuxStatus } from "@/app/lib/store";
import DailyRobux from "./DailyRobux";

export const metadata = {
  title: "Daily Robux",
};

export default async function RobuxPage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");

  const status = getDailyRobuxStatus(session.userData.id);
  if (!status) redirect("/login");

  return <DailyRobux initialStatus={status} />;
}
