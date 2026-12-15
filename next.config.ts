import type { NextConfig } from "next";
import path from "node:path";

// GitHub Pages: repo page serves from /<repo>/, user page from /
const raw = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim().replace(/\/+$/, "");
const basePath = raw && raw !== "/" ? (raw.startsWith("/") ? raw : `/${raw}`) : "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  turbopack: { root: path.resolve(process.cwd()) },
};

export default nextConfig;
