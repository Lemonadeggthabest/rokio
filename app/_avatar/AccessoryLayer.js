"use client";

import { useEffect, useState } from "react";
import { fetchAssetThumbnails } from "@/app/lib/rbx";
import { accessoryLayout, getAssetTypeName } from "@/app/lib/accessory";

// Draws worn Roblox accessories (published by asset ID) over the 3D preview
// using their public Roblox thumbnails. Roblox requires a login to download
// the UGC model itself, so the thumbnail is the closest available picture.
export default function AccessoryLayer({ accessories = [], className = "" }) {
  const [thumbs, setThumbs] = useState({});
  const key = accessories.map((asset) => asset.id).join(",");

  useEffect(() => {
    const missing = accessories
      .map((asset) => Number(asset.id))
      .filter((id) => Number.isFinite(id) && !thumbs[id]);
    if (!missing.length) return undefined;
    let cancelled = false;
    fetchAssetThumbnails(missing, "420x420")
      .then((map) => {
        if (!cancelled) setThumbs((current) => ({ ...current, ...map }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!accessories.length) return null;

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden z-10 ${className}`}>
      {accessories.map((asset) => {
        const url = thumbs[Number(asset.id)];
        if (!url) return null;
        const typeName = getAssetTypeName(asset);
        const layout = accessoryLayout(typeName, "fullbody");
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={asset.id}
            src={url}
            alt={asset.name || typeName}
            draggable={false}
            className="absolute select-none object-contain"
            style={{
              left: "50%",
              top: layout.top,
              height: layout.height,
              width: "auto",
              maxWidth: "86%",
              transform: "translateX(-50%)",
            }}
          />
        );
      })}
    </div>
  );
}
