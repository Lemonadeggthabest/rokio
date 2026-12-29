// Hidden placeholder used so an avatar with no clothing never shows the
// renderer's built-in default outfit. The client skips these ids in every
// "Currently Wearing" list.
export const BLANK_ASSET_ID = 3999999999999999;
export const BLANK_TEXTURE_ID = 3999999999999998;

export function isPlaceholderAssetId(id) {
  const value = Number(id);
  return value === BLANK_ASSET_ID || value === BLANK_TEXTURE_ID;
}

// Asset types that count as "worn items" for the default outfit strip.
export const STRIP_DEFAULT_TYPES = new Set([
  "TShirt",
  "Shirt",
  "Pants",
  "Hat",
  "Gear",
]);
