import Link from "next/link";
import SearchBar from "@/app/search/SearchBar";
import ItemThumb from "@/app/ItemThumb";
import { formatDate } from "@/app/lib/format";
import { ensureStoreReady, listItems } from "@/app/lib/store";

export const metadata = {
  title: "Marketplace",
};

const KIND_LABELS = {
  tshirt: "T-Shirt",
  shirt: "Shirt",
  pants: "Pants",
  accessory: "Accessory",
};

export default async function CatalogPage({ searchParams }) {
  await ensureStoreReady();
  const params = await searchParams;
  const keyword = typeof params?.keyword === "string" ? params.keyword.trim() : "";
  const items = listItems({ keyword });

  return (
    <div className="max-w-[1180px] mx-auto w-full px-6 mt-5 pb-10">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-[32px] font-extrabold leading-tight">Marketplace</h1>
          <p className="text-sm text-gray-400 mt-1">Avatar items created by the Rokio community</p>
        </div>
        <div className="ml-auto">
          <SearchBar type="marketplace" placeholder="Search Marketplace" initialKeyword={keyword} />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="section rounded-lg p-10 text-center text-gray-300 mt-6">
          <div className="font-bold text-xl text-white mb-1">No items yet</div>
          {keyword ? (
            <div>No items found for “{keyword}”.</div>
          ) : (
            <div>
              Items published to the Rokio Marketplace will show up here once they are created.{" "}
              <Link href="/create" className="text-emerald-400 hover:underline">Create an item</Link>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/catalog/${item.id}`}
              className="section rounded-lg overflow-hidden hover:no-underline hover:bg-[#45474a] transition-colors"
            >
              <div className="aspect-square bg-neutral-800 flex items-center justify-center overflow-hidden">
                <ItemThumb item={item} />
              </div>
              <div className="p-3">
                <div className="font-bold truncate">{item.name}</div>
                <div className="text-xs text-gray-400 truncate">
                  by @{item.creator.username} · {formatDate(item.createdAt)}
                </div>
                <div className="mt-1 font-bold text-sm flex items-center gap-1">
                  <span className="icon-spritesheet-5 icon-robux-small" />
                  {item.price.toLocaleString("en-US")}
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">{KIND_LABELS[item.kind] || "Item"}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
