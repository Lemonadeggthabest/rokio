"use client";

import { ensureAvatarRenderer } from "./avatarRenderer";
import { BLANK_ASSET_ID, STRIP_DEFAULT_TYPES } from "@/app/lib/avatarPlaceholder";

// Removes the stock avatar clothes and accessories so only the uploaded
// accessory is shown on the preview picture.
function stripToEmptyLook(outfit) {
  if (!outfit || !Array.isArray(outfit.assets)) return;
  for (const asset of [...outfit.assets]) {
    const typeName = asset.assetType?.name;
    if (
      typeName &&
      (STRIP_DEFAULT_TYPES.has(typeName) || typeName.endsWith("Accessory")) &&
      Number(asset.id) !== BLANK_ASSET_ID
    ) {
      outfit.removeAsset(asset.id);
    }
  }
  if (!outfit.containsAssetType("Pants")) {
    outfit.addAsset(BLANK_ASSET_ID, "Pants", "Blank Pants");
  }
}

// Renders a square preview picture (data URL) of an uploaded accessory by
// putting it on the default avatar in the 3D renderer.
export async function generateAccessoryThumb(item, size = 256) {
  if (!item?.assetId || !item?.assetType) return null;
  try {
    const mod = await ensureAvatarRenderer();
    const { API, Authentication, generateOutfitThumbnail } = mod;
    const model = await API.Avatar.GetUserAvatarModel(1);
    if (!model?.outfit) return null;
    stripToEmptyLook(model.outfit);
    model.outfit.addAsset(Number(item.assetId), item.assetType, item.name || "Accessory");
    const result = await generateOutfitThumbnail(
      new Authentication(),
      model,
      [size, size],
      "png",
      1,
      false,
      false,
      undefined,
      "default"
    );
    if (typeof result === "string" && result.startsWith("data:image/")) return result;
    return null;
  } catch (error) {
    console.warn("Could not render the accessory preview", error);
    return null;
  }
}
