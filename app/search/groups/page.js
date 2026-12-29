import SearchTabs from "../SearchTabs";
import SearchBar from "../SearchBar";

export const metadata = {
  title: "Groups",
};

export default async function SearchGroupsPage({ searchParams }) {
  const params = await searchParams;
  const keyword = typeof params?.keyword === "string" ? params.keyword.trim() : "";

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[28px] font-extrabold leading-tight">Groups</h1>
      <div className="mt-3">
        <SearchBar type="groups" initialKeyword={keyword} placeholder="Search groups" autoFocus={!keyword} />
      </div>
      <SearchTabs type="groups" keyword={keyword} />

      {keyword && (
        <div className="mt-4 text-sm text-gray-300">
          No groups found for “{keyword}”
        </div>
      )}
      {!keyword && <div className="mt-6 text-gray-400 text-sm">Search for groups by name or keyword.</div>}

      <div className="section rounded-lg p-8 text-center text-gray-300 mt-4">
        <div className="font-bold text-lg text-white mb-1">No groups yet</div>
        Groups created on Rokio will show up here.
      </div>
    </div>
  );
}
