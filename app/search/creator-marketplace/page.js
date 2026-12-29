import SearchTabs from "../SearchTabs";

export const metadata = {
  title: "Creator Marketplace",
};

export default async function SearchCreatorMarketplacePage({ searchParams }) {
  const params = await searchParams;
  const keyword = typeof params?.keyword === "string" ? params.keyword.trim() : "";

  return (
    <div className="max-w-[1180px] mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[28px] font-extrabold leading-tight">Creator Marketplace</h1>
      <div className="text-sm text-gray-400 mt-1">
        {keyword
          ? `Creator Marketplace results for “${keyword}”`
          : "Search assets published by creators for use in your experiences"}
      </div>
      <SearchTabs type="creator-marketplace" keyword={keyword} />

      <div className="section rounded-lg p-10 text-center text-gray-300 mt-6">
        <div className="font-bold text-xl text-white mb-1">No assets yet</div>
        {keyword ? (
          <div>No assets found for “{keyword}”.</div>
        ) : (
          <div>Assets published by creators will show up here once they are created.</div>
        )}
      </div>
    </div>
  );
}
