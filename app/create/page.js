import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPublicUser, listItems } from "@/app/lib/store";
import { ITEM_KINDS } from "@/app/lib/items";
import CreateView from "./CreateView";

export const metadata = {
  title: "Create",
};

export default async function CreatePage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");
  const user = getPublicUser(session.userData.id);
  if (!user) redirect("/login");

  const myItems = listItems().filter((item) => item.creator?.id === user.id);

  return (
    <CreateView
      isOwner={Boolean(user.isAdmin)}
      canModerate={Boolean(user.isAdmin || user.isStaff || user.isAssetModerator)}
      myItems={myItems}
      clothingSpecs={{
        tshirt: { label: ITEM_KINDS.tshirt.label, width: ITEM_KINDS.tshirt.width, height: ITEM_KINDS.tshirt.height },
        shirt: { label: ITEM_KINDS.shirt.label, width: ITEM_KINDS.shirt.width, height: ITEM_KINDS.shirt.height },
        pants: { label: ITEM_KINDS.pants.label, width: ITEM_KINDS.pants.width, height: ITEM_KINDS.pants.height },
      }}
      accessoryTypes={["Hat", "HairAccessory", "FaceAccessory", "NeckAccessory", "ShoulderAccessory", "FrontAccessory", "BackAccessory", "WaistAccessory"]}
    />
  );
}
