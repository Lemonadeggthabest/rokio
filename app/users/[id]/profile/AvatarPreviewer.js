"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import AvatarViewer from "@/app/_avatar/AvatarViewer";
import AccessoryLayer from "@/app/_avatar/AccessoryLayer";
import { generateAvatarHeadshot } from "@/app/_avatar/headshot";
import { ANIMATION_ASSET_TYPES } from "@/app/_avatar/catalog";
import { useAvatarModel } from "@/app/_avatar/useAvatarModel";
import { isRobloxAccessoryAsset } from "@/app/lib/accessory";
import { saveAvatarHeadshotAction } from "@/app/lib/actions";
import { fetchAssetThumbnails } from "@/app/lib/rbx";
import { isPlaceholderAssetId } from "@/app/lib/avatarPlaceholder";

function WornTile({ asset, thumbnail }) {
  return (
    <div
      title={asset.name}
      className="aspect-square rounded-lg bg-neutral-800 flex items-center justify-center overflow-hidden"
    >
      {thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail} alt={asset.name} className="w-full h-full object-contain p-1" loading="lazy" />
      ) : (
        <span className="text-[10px] text-gray-400 text-center px-1 leading-tight line-clamp-3">{asset.name}</span>
      )}
    </div>
  );
}

export default function AvatarPreviewer({ savedOutfit = null, isOwnProfile = false, hasHeadshot = false }) {
  const router = useRouter();
  const [rendererStatus, setRendererStatus] = useState("loading");
  const [assetThumbs, setAssetThumbs] = useState({});
  const { model, loading, error } = useAvatarModel({ savedOutfit });
  const headshotRequestedRef = useRef(false);

  const worn = useMemo(() => {
    if (!model) return [];
    return model.outfit.assets
      .filter((asset) => !ANIMATION_ASSET_TYPES.has(asset.assetType?.name) && !isPlaceholderAssetId(asset.id))
      .map((asset) => ({ id: asset.id, name: asset.name, typeName: asset.assetType?.name }));
  }, [model]);

  const overlayAccessories = useMemo(
    () => worn.filter((asset) => isRobloxAccessoryAsset({ id: asset.id, typeName: asset.typeName })),
    [worn]
  );

  // Keep the profile picture in sync with the saved avatar for players who
  // saved before pictures existed (or if the picture failed to render on save).
  useEffect(() => {
    if (!isOwnProfile || hasHeadshot || !model || rendererStatus !== "rendered") return;
    if (headshotRequestedRef.current) return;
    headshotRequestedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const picture = await generateAvatarHeadshot(model);
        if (!picture || cancelled) return;
        const result = await saveAvatarHeadshotAction(picture);
        if (result?.ok && !cancelled) router.refresh();
      } catch {
        // Picture is optional; the avatar itself is already saved.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOwnProfile, hasHeadshot, model, rendererStatus, router]);

  useEffect(() => {
    const missing = worn.map((asset) => asset.id).filter((id) => !assetThumbs[id]);
    if (!missing.length) return undefined;
    let cancelled = false;
    fetchAssetThumbnails(missing, "110x110")
      .then((thumbs) => {
        if (!cancelled) setAssetThumbs((current) => ({ ...current, ...thumbs }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [worn, assetThumbs]);

  return (
    <>
      <div className="flex items-baseline justify-between">
        <span className="text-xl font-bold">Currently Wearing</span>
        {isOwnProfile && (
          <Link href="/my/avatar" className="text-sm text-emerald-400 hover:underline">
            Customise in Avatar Editor
          </Link>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 mt-2 gap-0">
        <div className="relative bg-neutral-900 h-[340px] flex flex-col rounded-l-lg overflow-hidden">
          {model && rendererStatus !== "error" && (
            <AvatarViewer
              model={model}
              className="absolute inset-0 cursor-grab active:cursor-grabbing"
              onStatus={(status) => setRendererStatus(status)}
            />
          )}
          <AccessoryLayer accessories={overlayAccessories} />

          {(loading || (model && rendererStatus === "loading")) && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-300 pointer-events-none">
              Loading avatar…
            </div>
          )}

          {error && !model && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-300 px-6 text-center">
              {error}
            </div>
          )}

          {rendererStatus === "error" && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-300 px-6 text-center pointer-events-none">
              3D preview is unavailable in this browser.
            </div>
          )}

          {model && rendererStatus === "rendered" && (
            <div className="absolute bottom-2 left-3 text-[11px] text-gray-400 pointer-events-none">
              Drag to rotate · Scroll to zoom
            </div>
          )}
        </div>

        <div className="bg-neutral-700 py-5 px-5 rounded-r-lg">
          {worn.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-300 text-center">
              {loading ? "Loading items…" : "Nothing worn yet."}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-4">
              {worn.map((asset) => (
                <WornTile key={asset.id} asset={asset} thumbnail={assetThumbs[asset.id]} />
              ))}
            </div>
          )}
          <div className="pt-3 flex items-center justify-center gap-1.5">
            {worn.slice(0, Math.max(1, Math.ceil(worn.length / 8))).map((asset) => (
              <span key={asset.id} className="w-2 h-2 bg-gray-100 inline-block rounded-full opacity-80" />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
