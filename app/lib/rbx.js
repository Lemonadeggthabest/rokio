export const RBX_PROXY_PATH = "/api/rbx";
export const ROBLOX_URL_PATTERN = /^https?:\/\/([a-z0-9-]+\.)*(roblox\.com|rbxcdn\.com)\//i;

export function rbxUrl(url) {
  return `${RBX_PROXY_PATH}?url=${encodeURIComponent(url)}`;
}

export async function rbxJson(url, options) {
  const response = await fetch(rbxUrl(url), { cache: "no-store", ...options });
  if (!response.ok) {
    throw new Error(`Asset request failed (${response.status})`);
  }
  return response.json();
}

export async function fetchAssetThumbnails(assetIds, size = "150x150") {
  if (!assetIds.length) return {};
  const json = await rbxJson(
    `https://thumbnails.roblox.com/v1/assets?assetIds=${assetIds.join(",")}&size=${size}&format=Png&isCircular=false`
  );
  const map = {};
  for (const entry of json?.data ?? []) {
    if (entry.state === "Completed" && entry.imageUrl) map[entry.targetId] = entry.imageUrl;
  }
  return map;
}
