"use client";

import { useEffect, useState } from "react";
import { fetchAssetThumbnails } from "@/app/lib/rbx";
import { generateAccessoryThumb } from "@/app/_avatar/accessoryThumb";
import { saveItemThumbAction } from "@/app/lib/actions";

// Shows the preview image for a marketplace item. Uploaded clothing uses the
// stored upload; uploaded .rbxm accessories get a 3D preview picture rendered
// once and kept on the item; Roblox accessories use Roblox thumbnails.
export default function ItemThumb({ item, alt = "", className = "w-full h-full object-contain p-2" }) {
  const [thumb, setThumb] = useState(item.thumb || null);

  useEffect(() => {
    setThumb(item.thumb || null);
    if (item.thumb) return undefined;
    let cancelled = false;

    if (item.kind === "accessory" && item.file && item.assetId) {
      generateAccessoryThumb(item)
        .then((dataUrl) => {
          if (cancelled || !dataUrl) return;
          setThumb(dataUrl);
          Promise.resolve(saveItemThumbAction(item.id, dataUrl)).catch(() => {});
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }

    const assetId = item.robloxAssetId || (item.kind === "accessory" ? item.assetId : null);
    if (!assetId) return undefined;
    fetchAssetThumbnails([assetId], "150x150")
      .then((map) => {
        if (!cancelled && map[assetId]) setThumb(map[assetId]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [item.thumb, item.robloxAssetId, item.assetId, item.kind, item.file, item.id, item.assetType, item.name]);

  if (!thumb) {
    return (
      <div className={`flex items-center justify-center text-center text-xs text-gray-400 px-2 ${className}`}>
        {item.kind === "accessory" ? "Accessory" : item.kind === "tshirt" ? "T-Shirt" : item.kind === "shirt" ? "Shirt" : "Pants"}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumb} alt={alt || item.name} className={className} loading="lazy" />;
}
