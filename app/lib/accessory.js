import { isPlaceholderAssetId } from "@/app/lib/avatarPlaceholder";
import { isVirtualAssetId } from "@/app/lib/items";

// Accessory types published on Rokio as real Roblox asset IDs. Roblox now
// requires a Roblox login to download UGC model files, so these accessories
// are drawn from their public Roblox thumbnail in the 3D preview and in the
// saved profile picture instead of being loaded by the renderer.
export const ACCESSORY_TYPE_NAMES = new Set([
  "Hat",
  "HairAccessory",
  "FaceAccessory",
  "NeckAccessory",
  "ShoulderAccessory",
  "FrontAccessory",
  "BackAccessory",
  "WaistAccessory",
  "EarAccessory",
  "EyeAccessory",
  "EyebrowAccessory",
  "EyelashAccessory",
  "Gear",
]);

export function getAssetTypeName(asset) {
  if (!asset) return "";
  const type = asset.assetType;
  if (typeof type === "string") return type;
  if (type && typeof type.name === "string") return type.name;
  if (typeof asset.typeName === "string") return asset.typeName;
  return "";
}

export function isRobloxAccessoryAsset(asset) {
  const typeName = getAssetTypeName(asset);
  if (!ACCESSORY_TYPE_NAMES.has(typeName)) return false;
  const id = Number(asset?.id ?? asset?.assetId);
  if (!Number.isFinite(id) || id <= 0) return false;
  if (isPlaceholderAssetId(id) || isVirtualAssetId(id)) return false;
  return true;
}

// Approximate positions over the full-body 3D preview (percentage of the
// preview box). These are used for the worn accessory thumbnails.
const FULLBODY_LAYOUT = {
  Hat: { top: "3%", height: "34%" },
  HairAccessory: { top: "7%", height: "31%" },
  FaceAccessory: { top: "25%", height: "15%" },
  EyeAccessory: { top: "25%", height: "7%" },
  EyebrowAccessory: { top: "24%", height: "4%" },
  EyelashAccessory: { top: "26%", height: "4%" },
  NeckAccessory: { top: "38%", height: "15%" },
  ShoulderAccessory: { top: "29%", height: "19%" },
  FrontAccessory: { top: "34%", height: "24%" },
  BackAccessory: { top: "27%", height: "27%" },
  WaistAccessory: { top: "54%", height: "16%" },
  Gear: { top: "40%", height: "28%" },
  default: { top: "28%", height: "24%" },
};

// Approximate positions inside a square headshot used for the profile picture.
const HEADSHOT_LAYOUT = {
  Hat: { top: "0%", height: "56%" },
  HairAccessory: { top: "2%", height: "56%" },
  FaceAccessory: { top: "43%", height: "20%" },
  EyeAccessory: { top: "42%", height: "9%" },
  EyebrowAccessory: { top: "40%", height: "6%" },
  EyelashAccessory: { top: "44%", height: "5%" },
  NeckAccessory: { top: "68%", height: "20%" },
  ShoulderAccessory: { top: "62%", height: "24%" },
  FrontAccessory: { top: "60%", height: "30%" },
  BackAccessory: { top: "24%", height: "60%" },
  WaistAccessory: { top: "86%", height: "18%" },
  Gear: { top: "62%", height: "32%" },
  default: { top: "28%", height: "40%" },
};

export function accessoryLayout(typeName, mode = "fullbody") {
  const map = mode === "headshot" ? HEADSHOT_LAYOUT : FULLBODY_LAYOUT;
  return map[typeName] || map.default;
}
