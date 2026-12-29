import Link from "next/link";

export const SEARCH_TYPES = [
  { id: "users", label: "People" },
  { id: "experiences", label: "Experiences" },
  { id: "marketplace", label: "Marketplace" },
  { id: "groups", label: "Groups" },
  { id: "creator-marketplace", label: "Creator Marketplace" },
];

export default function SearchTabs({ type, keyword = "" }) {
  const suffix = keyword ? `?keyword=${encodeURIComponent(keyword)}` : "";
  return (
    <div className="flex flex-wrap gap-1 border-b border-neutral-600 mt-4">
      {SEARCH_TYPES.map((entry) => (
        <Link
          key={entry.id}
          href={`/search/${entry.id}${suffix}`}
          className={`px-4 py-2.5 text-sm font-medium hover:no-underline hover:bg-white/5 ${
            entry.id === type ? "about-boxshadow text-white" : "text-gray-300"
          }`}
        >
          {entry.label}
        </Link>
      ))}
    </div>
  );
}
