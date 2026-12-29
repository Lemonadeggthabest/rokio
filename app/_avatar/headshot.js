"use client";

import { ensureAvatarRenderer } from "@/app/_avatar/avatarRenderer";
import { accessoryLayout, isRobloxAccessoryAsset } from "@/app/lib/accessory";
import { fetchAssetThumbnails } from "@/app/lib/rbx";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image failed to load"));
    image.src = src;
  });
}

// Renders a square avatar headshot (data URL) for the profile picture. UGC
// accessories cannot be downloaded without a Roblox login, so they are
// removed from the 3D render and drawn on top from their Roblox thumbnails.
export async function generateAvatarHeadshot(model, size = 256) {
  if (!model?.outfit) return null;
  try {
    const mod = await ensureAvatarRenderer();
    const { Authentication, generateOutfitThumbnail } = mod;

    const clean = typeof model.clone === "function" ? model.clone() : model;
    const accessories = [];
    for (const asset of [...clean.outfit.assets]) {
      if (isRobloxAccessoryAsset(asset)) {
        accessories.push({ id: Number(asset.id), typeName: asset.assetType?.name });
        clean.outfit.removeAsset(asset.id);
      }
    }

    const result = await generateOutfitThumbnail(
      new Authentication(),
      clean,
      [size, size],
      "png",
      1,
      false,
      false,
      undefined,
      "avatarHeadshot"
    );
    if (typeof result !== "string" || !result.startsWith("data:image/")) return null;
    if (!accessories.length) return result;

    const thumbMap = await fetchAssetThumbnails(
      accessories.map((asset) => asset.id),
      "420x420"
    ).catch(() => ({}));

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return result;

    const base = await loadImage(result);
    context.drawImage(base, 0, 0, size, size);

    for (const asset of accessories) {
      const url = thumbMap[asset.id];
      if (!url) continue;
      try {
        const image = await loadImage(url);
        const layout = accessoryLayout(asset.typeName, "headshot");
        const height = (parseFloat(layout.height) / 100) * size;
        const width = image.width && image.height ? (image.width / image.height) * height : height;
        const top = (parseFloat(layout.top) / 100) * size;
        context.drawImage(image, size / 2 - width / 2, top, width, height);
      } catch {
        // Skip an accessory image that cannot be loaded.
      }
    }

    return canvas.toDataURL("image/png");
  } catch (error) {
    console.warn("Could not render the avatar picture", error);
    return null;
  }
}
