import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { BLANK_ASSET_ID, isPlaceholderAssetId } from "@/app/lib/avatarPlaceholder";
import { ACCESSORY_ASSET_TYPE_IDS, parseVirtualAssetId } from "@/app/lib/items";
import { ensureStoreReady, getItemForVirtualAsset } from "@/app/lib/store";

const ALLOWED_HOST = /(^|\.)(roblox\.com|rbxcdn\.com)$/i;

export const dynamic = "force-dynamic";

const KIND_TO_ASSET_TYPE_ID = { tshirt: 2, shirt: 11, pants: 12 };

function virtualMeta(rawId) {
  if (isPlaceholderAssetId(rawId)) {
    return { assetTypeId: Number(rawId) === BLANK_ASSET_ID ? 12 : 1 };
  }
  const parsed = parseVirtualAssetId(rawId);
  if (!parsed) return null;
  const found = getItemForVirtualAsset(rawId);
  if (!found) return null;
  if (parsed.isTexture) return { assetTypeId: 1 };
  if (found.item.kind === "accessory") {
    const accessoryTypeId = ACCESSORY_ASSET_TYPE_IDS[found.item.assetType];
    return accessoryTypeId ? { assetTypeId: accessoryTypeId } : null;
  }
  const typeId = KIND_TO_ASSET_TYPE_ID[found.item.kind];
  return typeId ? { assetTypeId: typeId } : null;
}

// Same-origin proxy for Roblox public APIs and asset delivery (used by the
// RoAvatar 3D renderer). Clothing uploaded on Rokio lives under virtual asset
// ids, so asset delivery requests for those ids are answered locally.
export async function GET(request) {
  await ensureStoreReady();
  const session = await auth();
  if (!session?.userData) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const target = request.nextUrl.searchParams.get("url");
  if (!target) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 });
  }

  let url;
  try {
    url = new URL(target);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  if ((url.protocol !== "https:" && url.protocol !== "http:") || !ALLOWED_HOST.test(url.hostname)) {
    return NextResponse.json({ error: "Host not allowed" }, { status: 400 });
  }

  // The renderer asks for some meshes and textures with legacy links such as
  // http://www.roblox.com/asset/?id=123. Send those to asset delivery.
  if (/(^|\.)roblox\.com$/i.test(url.hostname) && /^\/asset\/?$/i.test(url.pathname)) {
    const legacyId = url.searchParams.get("id") || "";
    if (/^\d+$/.test(legacyId)) {
      url = new URL(`https://assetdelivery.roblox.com/v1/asset/?id=${legacyId}`);
    }
  }

  if (url.protocol !== "https:" || !ALLOWED_HOST.test(url.hostname)) {
    return NextResponse.json({ error: "Host not allowed" }, { status: 400 });
  }

  // Virtual Rokio assets: answer asset metadata/location locally.
  if (url.hostname === "assetdelivery.roblox.com") {
    const assetId = url.searchParams.get("id");
    if (assetId) {
      const meta = virtualMeta(assetId);
      if (meta) {
        const location = `${request.nextUrl.origin}/api/virtual-asset?id=${encodeURIComponent(assetId)}`;
        if (url.pathname.includes("/v2/")) {
          return NextResponse.json({
            assetTypeId: meta.assetTypeId,
            locations: [{ location }],
          });
        }
        // v1 request: hand back the actual file bytes.
        const direct = await fetch(location);
        const headers = new Headers();
        const contentType = direct.headers.get("content-type");
        if (contentType) headers.set("content-type", contentType);
        return new Response(await direct.arrayBuffer(), { status: direct.status, headers });
      }
    }
  }

  try {
    const upstream = await fetch(url, {
      headers: { Accept: "*/*", "User-Agent": "Mozilla/5.0" },
      redirect: "follow",
      cache: "no-store",
    });

    const headers = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) headers.set("content-type", contentType);
    headers.set("cache-control", upstream.ok ? "public, max-age=3600" : "no-store");

    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: "Upstream request failed" }, { status: 502 });
  }
}
