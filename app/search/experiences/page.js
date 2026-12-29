import Link from "next/link";
import SearchBar from "../SearchBar";
import SearchTabs from "../SearchTabs";

export const metadata = {
  title: "Experiences",
};

export default async function SearchExperiencesPage({ searchParams }) {
  const params = await searchParams;
  const keyword = typeof params?.keyword === "string" ? params.keyword.trim() : "";

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[28px] font-extrabold leading-tight">Experiences</h1>
      <div className="mt-3">
        <SearchBar type="experiences" initialKeyword={keyword} placeholder="Search experiences" autoFocus={!keyword} />
      </div>
      <SearchTabs type="experiences" keyword={keyword} />

      {keyword && (
        <div className="mt-4 text-sm text-gray-300">
          No experiences found for “{keyword}”
        </div>
      )}
      {!keyword && (
        <div className="mt-6 text-gray-400 text-sm">Search for experiences by name or keyword.</div>
      )}

      <div className="section rounded-lg p-8 text-center text-gray-300 mt-4">
        <div className="font-bold text-lg text-white mb-1">No experiences yet</div>
        No experiences have been created on Rokio yet. Once they are published, you will be able to find them here.
        <div className="mt-3">
          <Link href="/home" className="text-emerald-400 text-sm hover:underline">Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
