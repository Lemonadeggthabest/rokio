export function slugify(value = "") {
  const slug = String(value)
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-");
  return slug || "experience";
}

export function gameHref(universeId, name) {
  return `/games/${universeId}/${encodeURIComponent(slugify(name))}`;
}

export function formatCount(value) {
  const n = Number(value) || 0;
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B+`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M+`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K+`;
  return String(n);
}

export function ratingPercent(up = 0, down = 0) {
  const total = up + down;
  if (!total) return null;
  return Math.round((up / total) * 100);
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatNumber(value) {
  return (Number(value) || 0).toLocaleString("en-US");
}
