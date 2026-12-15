import type { Metadata } from "next";
import { projects, categories } from "@/src/content/projects";
import { shotsFor } from "@/lib/shots";
import { Picker, type PickItem } from "@/components/Picker";

export const metadata: Metadata = {
  title: "Curation",
  robots: { index: false, follow: false },
};

const RECOMMENDED = new Set([
  "bkk-cctv-dsde",
  "PokerG",
  "Kortex",
  "Meridian",
  "smartdesklight",
  "spa-booking",
  "choyzzz",
  "prexam",
  "esg-clean",
  "Gold-10y",
  "bandit-solver",
  "CityG",
  "GoldXI",
  "SongG",
  "GAME",
  "Aurelis",
  "Graphite",
  "video-ads",
]);

export default function PickPage() {
  // Curation is a local tool. The site is a static export, so returning an empty
  // shell in a production build keeps the catalogue private without failing the build.
  if (process.env.NODE_ENV === "production") {
    return <main id="main" />;
  }

  const items: PickItem[] = projects
    .filter((project) => !project.hidden)
    .map((project) => ({
      slug: project.slug,
      name: project.displayName,
      what: project.whatItDoes ?? project.tagline,
      evidence: project.evidence ?? project.metrics[0]?.value ?? "",
      category: categories.find((c) => c.id === project.category)?.label ?? project.category,
      year: project.year,
      stack: project.stack,
      tier: project.tier ?? "index",
      featured: Boolean(project.featured),
      shot: shotsFor(project.slug, project.shots).desktop,
      recommended: RECOMMENDED.has(project.slug),
    }));

  const labels = categories.map((c) => c.label);

  return (
    <main id="main">
      <Picker items={items} categories={labels} />
    </main>
  );
}
