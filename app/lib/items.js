// Marketplace item constants shared by server code and the 3D avatar renderer.
//
// Clothing players upload is not hosted on Roblox, so every uploaded item gets
// a virtual asset id (and its texture a virtual texture id) in a private id
// range. The renderer's fetch hook (app/_avatar/avatarRenderer.js) recognises
// these ids and resolves them to the item's uploaded file through
// /api/virtual-asset.

export const VIRTUAL_ASSET_BASE = 4000000000000000;
export const VIRTUAL_TEXTURE_OFFSET = 500000;
export const VIRTUAL_ASSET_RANGE = 1000000;

export const ITEM_KINDS = {
  tshirt: {
    id: "tshirt",
    label: "T-Shirt",
    longLabel: "Classic T-Shirt",
    assetType: "TShirt",
    width: 420,
    height: 420,
  },
  shirt: {
    id: "shirt",
    label: "Shirt",
    longLabel: "Classic Shirt",
    assetType: "Shirt",
    width: 585,
    height: 559,
  },
  pants: {
    id: "pants",
    label: "Pants",
    longLabel: "Classic Pants",
    assetType: "Pants",
    width: 585,
    height: 559,
  },
  accessory: {
    id: "accessory",
    label: "Accessory",
    longLabel: "Accessory",
    assetType: null,
  },
};

export const CLOTHING_KINDS = ["tshirt", "shirt", "pants"];

export const ACCESSORY_TYPES = [
  { value: "Hat", label: "Hat" },
  { value: "HairAccessory", label: "Hair" },
  { value: "FaceAccessory", label: "Face" },
  { value: "NeckAccessory", label: "Neck" },
  { value: "ShoulderAccessory", label: "Shoulders" },
  { value: "FrontAccessory", label: "Front" },
  { value: "BackAccessory", label: "Back" },
  { value: "WaistAccessory", label: "Waist" },
];

// Roblox asset type ids for accessories. Used when the 3D renderer asks what
// kind of asset a virtual (uploaded) accessory id is.
export const ACCESSORY_ASSET_TYPE_IDS = {
  Hat: 8,
  HairAccessory: 41,
  FaceAccessory: 42,
  NeckAccessory: 43,
  ShoulderAccessory: 44,
  FrontAccessory: 45,
  BackAccessory: 46,
  WaistAccessory: 47,
};

export const MAX_ITEM_NAME_LENGTH = 60;
export const MAX_ITEM_PRICE = 1000000;

export function virtualAssetId(itemId) {
  return VIRTUAL_ASSET_BASE + Number(itemId);
}

export function virtualTextureId(itemId) {
  return VIRTUAL_ASSET_BASE + VIRTUAL_TEXTURE_OFFSET + Number(itemId);
}

export function parseVirtualAssetId(rawId) {
  const id = Number(rawId);
  if (!Number.isSafeInteger(id)) return null;
  if (id < VIRTUAL_ASSET_BASE || id >= VIRTUAL_ASSET_BASE + VIRTUAL_ASSET_RANGE) return null;
  if (id >= VIRTUAL_ASSET_BASE + VIRTUAL_TEXTURE_OFFSET) {
    return { itemId: id - VIRTUAL_ASSET_BASE - VIRTUAL_TEXTURE_OFFSET, isTexture: true };
  }
  return { itemId: id - VIRTUAL_ASSET_BASE, isTexture: false };
}

export function isVirtualAssetId(rawId) {
  return parseVirtualAssetId(rawId) !== null;
}

// Preview image for an item card. Clothing uses its uploaded image. Uploaded
// .rbxm accessories keep a rendered preview picture (thumbData); Roblox
// accessories use Roblox thumbnails (fetched client side).
export function itemThumbUrl(item) {
  if (!item) return null;
  if (item.thumbData) return item.thumbData;
  if (item.kind === "accessory") return null;
  return item.file ? `/api/uploads/${item.file}` : null;
}

export function assetTypeToKind(assetTypeName) {
  if (assetTypeName === "Shirt") return "shirt";
  if (assetTypeName === "Pants") return "pants";
  if (assetTypeName === "TShirt" || assetTypeName === "GraphicTShirt") return "tshirt";
  return null;
}
