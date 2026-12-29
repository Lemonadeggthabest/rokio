import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { getPublicItem, getPublicUser } from "@/app/lib/store";
import { ITEM_KINDS } from "@/app/lib/items";
import ItemDetail from "./ItemDetail";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const item = getPublicItem(id);
  return { title: item ? item.name : "Marketplace" };
}

export default async function CatalogItemPage({ params }) {
  const { id } = await params;
  const item = getPublicItem(id);
  if (!item) notFound();

  const session = await auth();
  const viewer = session?.userData ? getPublicUser(session.userData.id) : null;
  const owned = Boolean(viewer && (viewer.inventory || []).includes(item.id));
  const canManage = Boolean(
    viewer &&
      (viewer.id === item.creator.id ||
        viewer.isAdmin ||
        viewer.isStaff ||
        viewer.isAssetModerator)
  );

  return (
    <ItemDetail
      item={item}
      owned={owned}
      canManage={canManage}
      kindLabel={ITEM_KINDS[item.kind]?.label || "Item"}
    />
  );
}
