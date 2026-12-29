import SearchTabs from "../SearchTabs";

export const metadata = {
  title: "Marketplace",
};

export default async function SearchMarketplacePage({ searchParams }) {
  const params = await searchParams;
  const keyword = typeof params?.keyword === "string" ? params.keyword.trim() : "";

  return (
    <div className="max-w-[1180px] mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[28px] font-extrabold leading-tight">Marketplace</h1>
      <div className="text-sm text-gray-400 mt-1">
        {keyword ? `Marketplace results for “${keyword}”` : "Search the Marketplace"}
      </div>
      <SearchTabs type="marketplace" keyword={keyword} />

      <div className="section rounded-lg p-10 text-center text-gray-300 mt-6">
        <div className="font-bold text-xl text-white mb-1">No items yet</div>
        {keyword ? (
          <div>No items found for “{keyword}”.</div>
        ) : (
          <div>Items published to the Rokio Marketplace will show up here once they are created.</div>
        )}
      </div>
    </div>
  );
}
