import Link from "next/link";
import SearchBar from "../SearchBar";
import SearchTabs from "../SearchTabs";
import { ensureStoreReady, searchPublicUsers } from "@/app/lib/store";

export const metadata = {
  title: "People",
};

export default async function SearchUsersPage({ searchParams }) {
  await ensureStoreReady();
  const params = await searchParams;
  const keyword = typeof params?.keyword === "string" ? params.keyword.trim() : "";
  const users = keyword ? searchPublicUsers(keyword) : [];

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[28px] font-extrabold leading-tight">People</h1>
      <div className="mt-3">
        <SearchBar type="users" initialKeyword={keyword} placeholder="Search people" autoFocus={!keyword} />
      </div>
      <SearchTabs type="users" keyword={keyword} />

      {keyword && (
        <div className="mt-4 text-sm text-gray-300">
          {users.length > 0
            ? `${users.length} result${users.length === 1 ? "" : "s"} for “${keyword}”`
            : `No people found for “${keyword}”`}
        </div>
      )}

      {!keyword && (
        <div className="mt-6 text-gray-400 text-sm">Search for people by their username or display name.</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
        {users.map((user) => (
          <Link
            key={user.id}
            href={`/users/${user.id}/profile`}
            className="flex items-center gap-4 section rounded-lg p-3 hover:bg-[#45474a] hover:no-underline transition-colors"
          >
            <div className="w-[72px] h-[72px] rounded-full overflow-hidden bg-neutral-700 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/default-avatar.png"
                alt={`${user.username}'s avatar`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-lg flex items-center gap-1">
                <span className="truncate">{user.displayName}</span>
                {user.isVerified && <span className="icon-verified-small shrink-0" title="Verified Badge" />}
                {user.isOwner && <span className="icon-owner-small shrink-0" title="Owner Badge" />}
              </div>
              <div className="text-sm text-gray-400 truncate">@{user.username}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
