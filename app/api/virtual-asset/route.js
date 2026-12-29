import { NextResponse } from "next/server";
import { BLANK_ASSET_ID, BLANK_TEXTURE_ID, isPlaceholderAssetId } from "@/app/lib/avatarPlaceholder";
import { ITEM_KINDS, parseVirtualAssetId, virtualTextureId } from "@/app/lib/items";
import { ensureStoreReady, getItemForVirtualAsset } from "@/app/lib/store";
import { readUploadFile, uploadContentType } from "@/app/lib/files";

export const dynamic = "force-dynamic";

// 1x1 fully transparent PNG.
const TRANSPARENT_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

function clothingXml(kind, textureId) {
  if (kind === "tshirt") {
    return `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4"><External>null</External><External>nil</External><Item class="ShirtGraphic" referent="RBX0"><Properties><Content name="Graphic"><url>rbxassetid://${textureId}</url></Content><string name="Name">Graphic</string></Properties></Item></roblox>`;
  }
  if (kind === "shirt") {
    return `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4"><External>null</External><External>nil</External><Item class="Shirt" referent="RBX0"><Properties><Content name="ShirtTemplate"><url>rbxassetid://${textureId}</url></Content><string name="Name">Shirt</string></Properties></Item></roblox>`;
  }
  if (kind === "pants") {
    return `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4"><External>null</External><External>nil</External><Item class="Pants" referent="RBX0"><Properties><Content name="PantsTemplate"><url>rbxassetid://${textureId}</url></Content><string name="Name">Pants</string></Properties></Item></roblox>`;
  }
  return null;
}

// Serves the asset files for clothing and accessories uploaded to Rokio. The
// RoAvatar renderer asks for these through the virtual ids created in
// app/lib/items.js.
export async function GET(request) {
  const id = request.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  if (isPlaceholderAssetId(id)) {
    if (Number(id) === BLANK_ASSET_ID) {
      return new NextResponse(clothingXml("pants", BLANK_TEXTURE_ID), {
        status: 200,
        headers: { "content-type": "application/xml" },
      });
    }
    return new NextResponse(TRANSPARENT_PNG, {
      status: 200,
      headers: { "content-type": "image/png" },
    });
  }

  const parsed = parseVirtualAssetId(id);
  if (!parsed) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await ensureStoreReady();
  const found = getItemForVirtualAsset(id);
  if (!found) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { item, isTexture } = found;

  // Uploaded accessories (.rbxm / .rbxmx) are served as-is so the RoAvatar
  // renderer can load the real 3D model.
  if (item.kind === "accessory") {
    if (isTexture || !item.file) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const data = await readUploadFile(item.file);
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return new NextResponse(data, {
      status: 200,
      headers: {
        "content-type": uploadContentType(item.file),
        "cache-control": "public, max-age=3600",
      },
    });
  }

  if (!isTexture) {
    const kind = ITEM_KINDS[item.kind] ? item.kind : null;
    const xml = kind ? clothingXml(kind, virtualTextureId(item.id)) : null;
    if (!xml) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return new NextResponse(xml, { status: 200, headers: { "content-type": "application/xml" } });
  }

  if (!item.file) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const data = await readUploadFile(item.file);
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(data, {
    status: 200,
    headers: {
      "content-type": uploadContentType(item.file),
      "cache-control": "public, max-age=3600",
    },
  });
}
