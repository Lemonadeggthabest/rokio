import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listUserCommunities } from "@/app/lib/store";

export const metadata = {
  title: "My Communities",
};

export default async function MyGroupsPage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");
  const { joined, pending } = listUserCommunities(session.userData.id);

  return (
    <div className="max-w-6xl mx-auto w-full px-6 mt-5 pb-8">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <h1 className="text-[32px] font-extrabold leading-none">My Communities</h1>
          <p className="text-sm text-gray-400 mt-1">{joined.length} joined · {pending.length} pending</p>
        </div>
        <Link href="/communities" className="ml-auto bg-[#00b06f] hover:bg-[#009a61] text-white font-bold text-sm px-5 py-2 rounded-lg hover:no-underline">
          Browse Communities
        </Link>
      </div>

      {joined.length === 0 && pending.length === 0 ? (
        <div className="section rounded-lg p-8 text-center text-gray-300 mt-5">
          <div className="font-bold text-lg text-white mb-1">No communities yet</div>
          Join or create a community to see it here.
        </div>
      ) : (
        <div className="flex flex-col gap-2 mt-5">
          {joined.map((community) => (
            <Link key={community.id} href={`/communities/${community.id}`} className="section rounded-lg p-3 hover:no-underline hover:bg-[#45474a]">
              <span className="font-bold">{community.name}</span>
              <span className="text-xs text-gray-400 ml-2">{community.rankName} · {community.memberCount} members</span>
            </Link>
          ))}
          {pending.map((community) => (
            <Link key={community.id} href={`/communities/${community.id}`} className="section rounded-lg p-3 opacity-80 hover:no-underline hover:bg-[#45474a]">
              <span className="font-bold">{community.name}</span>
              <span className="text-xs text-yellow-300 ml-2">Request pending</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
