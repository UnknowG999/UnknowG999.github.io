import type { Category } from "@/src/content/types";

export const CATEGORY_ORDER: Category[] = ["web", "game", "data", "3d", "tool"];

export const CATEGORY_LABELS: Record<Category, string> = {
  web: "Web & Product",
  game: "Games",
  data: "Data & Systems",
  "3d": "3D & Realtime",
  tool: "Tools",
};

export function categoryLabel(category: Category): string {
  return CATEGORY_LABELS[category] ?? category;
}
