import Link from "next/link";
import { notFound } from "next/navigation";
import { ensureStoreReady, getPublicUser } from "@/app/lib/store";
import FriendsTabs from "./FriendsTabs";

export const metadata = {
  title: "Friends",
};

export default async function ProfileFriendsPage({ params }) {
  await ensureStoreReady();
  const { id } = await params;
  const user = getPublicUser(id);
  if (!user) notFound();

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <div className="flex items-center gap-3">
        <h1 className="text-[32px] font-extrabold leading-none">Friends</h1>
        <span className="text-sm text-gray-400 mt-1">of @{user.username}</span>
      </div>

      <FriendsTabs id={user.id} active="friends" counts={{ friends: 0, followers: 0, following: 0 }} />

      <div className="flex items-center justify-between mt-5">
        <h2 className="text-xl font-bold">0 Friends</h2>
        <Link href="/users/friends/friend-requests" className="text-sm text-emerald-400 hover:underline">
          Friend Requests
        </Link>
      </div>

      <div className="section rounded-lg p-8 text-center text-gray-300 mt-4">
        @{user.username} doesn&apos;t have any friends yet.
      </div>
    </div>
  );
}
