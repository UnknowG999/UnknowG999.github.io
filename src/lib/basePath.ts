/**
 * The site is exported statically and may be served from a repo sub-path
 * (GitHub Pages). `next/link` prefixes routes itself, but plain anchors and
 * <img> srcs do not, so internal hrefs go through this helper.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function withBase(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${basePath}${path}`;
}
