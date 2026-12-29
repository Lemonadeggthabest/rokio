import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import SearchBar from "@/app/search/SearchBar";
import { COMMUNITY_PRICE, getPublicUser, listCommunities } from "@/app/lib/store";
import { formatDate } from "@/app/lib/format";
import CreateCommunityForm from "./CreateCommunityForm";

export const metadata = {
  title: "Communities",
};

export default async function CommunitiesPage({ searchParams }) {
  const session = await auth();
  if (!session?.userData) redirect("/login");
  const viewer = getPublicUser(session.userData.id);
  if (!viewer) redirect("/login");

  const params = await searchParams;
  const keyword = typeof params?.keyword === "string" ? params.keyword.trim() : "";
  const communities = listCommunities({ keyword });

  return (
    <div className="max-w-6xl mx-auto w-full px-6 mt-5 pb-8">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-[32px] font-extrabold leading-none">Communities</h1>
          <p className="text-sm text-gray-400 mt-1">
            Find groups of people who share your interests and play together
          </p>
        </div>
        <div className="ml-auto">
          <SearchBar type="groups" placeholder="Search communities" initialKeyword={keyword} />
        </div>
      </div>

      <CreateCommunityForm />

      <h2 className="text-xl font-bold mt-7 mb-3">Discover Communities</h2>
      {communities.length === 0 ? (
        <div className="section rounded-lg p-8 text-center text-gray-300">
          <div className="font-bold text-lg text-white mb-1">No communities yet</div>
          {keyword ? `No communities found for “${keyword}”.` : "Be the first to create a community on Rokio."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {communities.map((community) => (
            <Link
              key={community.id}
              href={`/communities/${community.id}`}
              className="section rounded-lg p-4 hover:no-underline hover:bg-[#45474a] transition-colors block"
            >
              <div className="font-bold text-lg truncate">{community.name}</div>
              <div className="text-xs text-gray-400">
                Owner @{community.owner?.username || "unknown"} · {community.memberCount} members ·{" "}
                {community.joinMode === "manual" ? "Manual approval" : "Open to join"}
              </div>
              {community.description && (
                <div className="text-sm text-gray-300 mt-2 line-clamp-2">{community.description}</div>
              )}
              <div className="text-[11px] text-gray-500 mt-2">Created {formatDate(community.createdAt)}</div>
            </Link>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-500 mt-6">
        Creating a community costs {COMMUNITY_PRICE} Rokis. Your balance: {viewer.rokis} Rokis.
      </p>
    </div>
  );
}
