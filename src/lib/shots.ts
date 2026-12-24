import fs from "node:fs";
import path from "node:path";

export type ShotPair = { desktop?: string; mobile?: string };

function exists(publicPath?: string): string | undefined {
  if (!publicPath) return undefined;
  try {
    return fs.existsSync(path.join(process.cwd(), "public", publicPath)) ? publicPath : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Screenshots live at /shots/<slug>/desktop.png by convention, and the data file
 * can override either file. Only paths that exist on disk are returned, so a
 * missing capture never leaves a broken frame. Server-only.
 */
export function shotsFor(slug: string, shots?: ShotPair): ShotPair {
  return {
    desktop: exists(shots?.desktop ?? `/shots/${slug}/desktop.png`),
    mobile: exists(shots?.mobile ?? `/shots/${slug}/mobile.png`),
  };
}

export function existingShots(shots?: ShotPair): ShotPair {
  return {
    desktop: exists(shots?.desktop),
    mobile: exists(shots?.mobile),
  };
}

/** Returns the public path only if the file is really on disk. */
export function existingFile(publicPath?: string): string | undefined {
  return exists(publicPath);
}
