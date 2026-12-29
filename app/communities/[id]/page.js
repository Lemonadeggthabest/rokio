import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { getCommunity } from "@/app/lib/store";
import CommunityView from "./CommunityView";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const community = getCommunity(id);
  return { title: community ? community.name : "Community" };
}

export default async function CommunityPage({ params }) {
  const { id } = await params;
  const session = await auth();
  const viewerId = session?.userData?.id ?? null;
  const community = getCommunity(id, viewerId);
  if (!community) notFound();

  return <CommunityView initialCommunity={community} viewerId={viewerId} />;
}
