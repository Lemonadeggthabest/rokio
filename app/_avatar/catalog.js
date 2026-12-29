// Roblox asset type id -> canonical asset type name (matches AssetTypes in the
// RoAvatar renderer and the "assetType" field returned by catalog.roblox.com).
export const ASSET_TYPES = {
  2: "TShirt",
  8: "Hat",
  11: "Shirt",
  12: "Pants",
  17: "Head",
  18: "Face",
  19: "Gear",
  41: "HairAccessory",
  42: "FaceAccessory",
  43: "NeckAccessory",
  44: "ShoulderAccessory",
  45: "FrontAccessory",
  46: "BackAccessory",
  47: "WaistAccessory",
  57: "EarAccessory",
  58: "EyeAccessory",
  64: "TShirtAccessory",
  65: "ShirtAccessory",
  66: "PantsAccessory",
  67: "JacketAccessory",
  68: "SweaterAccessory",
  69: "ShortsAccessory",
  70: "LeftShoeAccessory",
  71: "RightShoeAccessory",
  72: "DressSkirtAccessory",
  76: "EyebrowAccessory",
  77: "EyelashAccessory",
  78: "MoodAnimation",
  79: "DynamicHead",
  88: "FaceMakeup",
  89: "LipMakeup",
  90: "EyeMakeup",
};

// Animation assets are part of the outfit, but Roblox does not list them in
// "Currently Wearing", so neither do we.
export const ANIMATION_ASSET_TYPES = new Set([
  "ClimbAnimation", "DeathAnimation", "FallAnimation", "IdleAnimation", "JumpAnimation",
  "RunAnimation", "SwimAnimation", "WalkAnimation", "PoseAnimation", "MoodAnimation", "EmoteAnimation",
]);

// The classic Roblox body color palette (hex values taken from Roblox BrickColors).
export const SKIN_TONES = [
  "#F2F3F3", "#ECE8DE", "#F3CF9B", "#FDEA8D", "#F5CD30", "#EEC4B6",
  "#EBB87F", "#F0D5A0", "#E8BAC8", "#D7C59A", "#EAB892", "#DCBC81",
  "#C7C1B7", "#A3A2A5", "#CC8E69", "#DA867A", "#D9856C", "#AE7A59",
  "#A05F35", "#7C5C46", "#635F62", "#624732", "#1B2A35", "#111111",
];

export const SCALE_SLIDERS = [
  { key: "height", label: "Height", min: 0.9, max: 1.05, step: 0.01 },
  { key: "width", label: "Width", min: 0.7, max: 1.0, step: 0.01 },
  { key: "head", label: "Head", min: 0.95, max: 1.0, step: 0.01 },
  { key: "proportion", label: "Proportion", min: 0.0, max: 1.0, step: 0.01 },
  { key: "bodyType", label: "Body Type", min: 0.0, max: 1.0, step: 0.01 },
];

export const ANIMATIONS = [
  { id: "idle", label: "Idle" },
  { id: "walk", label: "Walk" },
  { id: "run", label: "Run" },
  { id: "jump", label: "Jump" },
  { id: "fall", label: "Fall" },
  { id: "swim", label: "Swim" },
  { id: "climb", label: "Climb" },
];

// Catalog taxonomies come from catalog.roblox.com/v1/search/navigation-menu-items.
export const EDITOR_TABS = [
  {
    id: "body",
    label: "Body",
    subcategories: [
      { id: "skin-tone", label: "Skin Tone", kind: "skin-tone" },
      { id: "scaling", label: "Scaling", kind: "scaling" },
      { id: "hair", label: "Hair", kind: "catalog", taxonomy: "d6a7M7r9MMrpf7z7VxW9ZS" },
    ],
  },
  {
    id: "clothing",
    label: "Clothing",
    subcategories: [
      { id: "classic-shirts", label: "Classic Shirts", taxonomy: "2a2rf9qyeTd8W5iegK2Prc" },
      { id: "classic-tshirts", label: "Classic T-Shirts", taxonomy: "43H35nJKHzCQM63q3wPaJG" },
      { id: "classic-pants", label: "Classic Pants", taxonomy: "49cFNAJWuwiJJVUSADG6DR" },
      { id: "layered-shirts", label: "Shirts", taxonomy: "pJ71PxerdfEuarTNRtSZYs" },
      { id: "tshirts", label: "T-Shirts", taxonomy: "fLRqNzGqjX7MzcqeMro9hc" },
      { id: "sweaters", label: "Sweaters", taxonomy: "31M6WgEMmyq9TTfk3pUUpZ" },
      { id: "jackets", label: "Jackets", taxonomy: "kPZpEVNdProGcqMbj1jDKJ" },
      { id: "layered-pants", label: "Pants", taxonomy: "1MvRtnnsy2FJWmkErSBxBa" },
      { id: "dresses-skirts", label: "Dresses & Skirts", taxonomy: "oSSCBSqkQPZu6HataAUAxB" },
      { id: "shorts", label: "Shorts", taxonomy: "etAPg889P243JyjdbZCXhw" },
    ],
  },
  {
    id: "accessories",
    label: "Accessories",
    subcategories: [
      { id: "hats", label: "Hats", taxonomy: "thukPQUFe5EHxRrtsgq43u" },
      { id: "face", label: "Face", taxonomy: "b5rkQhGSfwhfTK177y6ERa" },
      { id: "neck", label: "Neck", taxonomy: "tvckLAbtDAGwF9Y2sph2Ce" },
      { id: "shoulder", label: "Shoulders", taxonomy: "8i1sggNTrxoN799hpRrR1S" },
      { id: "front", label: "Front", taxonomy: "kj535RzJxHTCnXPBLo5KaE" },
      { id: "back", label: "Back", taxonomy: "7yGywzp5JeDsNjhXWJqSw3" },
      { id: "waist", label: "Waist", taxonomy: "6jYQPDtkVwQZcKtvVpyYAN" },
    ],
  },
  {
    id: "animations",
    label: "Animations",
    kind: "animations",
  },
];

export function isWearing(outfit, assetId) {
  return Boolean(outfit.getAssetId(assetId));
}

// Equips or unequips a catalog asset on a RoAvatar Outfit. Returns true when
// the outfit changed.
export function toggleAsset(outfit, item) {
  const typeName = ASSET_TYPES[item.assetType];
  if (!typeName) return false;

  if (outfit.getAssetId(item.id)) {
    outfit.removeAsset(item.id);
    return true;
  }
  outfit.addAsset(item.id, typeName, item.name, Boolean(item.supportsHeadShapes));
  return true;
}
