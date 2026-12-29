import Link from "next/link";
import { notFound } from "next/navigation";
import ItemThumb from "@/app/ItemThumb";
import { ensureStoreReady, getPublicUser, listInventoryItems } from "@/app/lib/store";

export const metadata = {
  title: "Inventory",
};

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "tshirt", label: "T-Shirts" },
  { id: "shirt", label: "Shirts" },
  { id: "pants", label: "Pants" },
  { id: "accessory", label: "Accessories" },
];

export default async function InventoryPage({ params, searchParams }) {
  await ensureStoreReady();
  const { id } = await params;
  const query = await searchParams;
  const user = getPublicUser(id);
  if (!user) notFound();

  const allItems = listInventoryItems(user.id);
  const active = CATEGORIES.find((category) => category.id === query?.category) ?? CATEGORIES[0];
  const items = active.id === "all" ? allItems : allItems.filter((item) => item.kind === active.id);
  const countFor = (categoryId) =>
    categoryId === "all" ? allItems.length : allItems.filter((item) => item.kind === categoryId).length;

  return (
    <div className="max-w-6xl mx-auto w-full px-6 mt-5 pb-8">
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="text-[32px] font-extrabold leading-none">Inventory</h1>
        <span className="text-sm text-gray-400 mb-0.5">@{user.username} · {allItems.length} items</span>
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        {CATEGORIES.map((category) => (
          <Link
            key={category.id}
            href={`/users/${user.id}/inventory${category.id === "all" ? "" : `?category=${category.id}`}`}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors hover:no-underline ${
              category.id === active.id ? "bg-white text-black" : "bg-[#393b3d] text-gray-200 hover:bg-[#45474a]"
            }`}
          >
            {category.label} ({countFor(category.id)})
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="section rounded-lg p-8 text-center text-gray-300 mt-5">
          <div className="font-bold text-lg text-white mb-1">This inventory is empty</div>
          Buy items in the <Link href="/catalog" className="text-emerald-400 hover:underline">Marketplace</Link> to see them here.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-5">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/catalog/${item.id}`}
              className="section rounded-lg overflow-hidden hover:no-underline hover:bg-[#45474a] transition-colors"
            >
              <div className="aspect-square bg-neutral-800 flex items-center justify-center overflow-hidden">
                <ItemThumb item={item} />
              </div>
              <div className="p-2">
                <div className="font-bold text-sm truncate">{item.name}</div>
                <div className="text-[11px] text-gray-400 truncate">by @{item.creator.username}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
