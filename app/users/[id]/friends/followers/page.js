import { notFound } from "next/navigation";
import { ensureStoreReady, getPublicUser } from "@/app/lib/store";
import FriendsTabs from "../FriendsTabs";

export const metadata = {
  title: "Followers",
};

export default async function ProfileFollowersPage({ params }) {
  await ensureStoreReady();
  const { id } = await params;
  const user = getPublicUser(id);
  if (!user) notFound();

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <div className="flex items-center gap-3">
        <h1 className="text-[32px] font-extrabold leading-none">Followers</h1>
        <span className="text-sm text-gray-400 mt-1">of @{user.username}</span>
      </div>
      <FriendsTabs id={user.id} active="followers" counts={{ friends: 0, followers: 0, following: 0 }} />
      <h2 className="text-xl font-bold mt-5">0 Followers</h2>
      <div className="section rounded-lg p-8 text-center text-gray-300 mt-4">
        @{user.username} doesn&apos;t have any followers yet.
      </div>
    </div>
  );
}
