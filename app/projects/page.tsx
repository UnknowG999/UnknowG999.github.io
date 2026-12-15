import type { Metadata } from "next";
import { visibleProjects } from "@/src/content/projects";
import { categoryLabel } from "@/lib/categories";
import { ProjectIndex, type IndexRow } from "@/components/ProjectIndex";
import s from "@/components/ProjectIndex.module.css";

export const metadata: Metadata = {
  title: "Index of projects",
  description:
    "Every project in the portfolio, one row each: what it does, the strongest piece of evidence behind it, and the stack it was built with.",
};

/** Plain-language fallback so a missing field never leaves an empty column. */
function evidenceFor(project: (typeof visibleProjects)[number]): string {
  if (project.evidence) return project.evidence;
  const first = project.metrics[0];
  return first ? `${first.value} ${first.label}` : "no metric";
}

export default function ProjectsPage() {
  const rows: IndexRow[] = visibleProjects.map((project) => ({
    slug: project.slug,
    name: project.displayName,
    what: project.whatItDoes ?? project.tagline,
    evidence: evidenceFor(project),
    category: project.category,
    categoryLabel: categoryLabel(project.category),
    year: project.year,
    stack: project.stack,
    gallery: project.tier === "gallery",
  }));

  return (
    <main id="main" className={s.page}>
      <div className="wrap">
        <header className={s.head}>
          <p className={s.headRow}>
            <span className={s.label}>Index</span>
            <span className={s.label}>Portfolio, 2026</span>
          </p>
          <h1 className={s.title}>Every project, on one page</h1>
          <p className={s.note}>
            The whole catalogue in one table, one sentence each, so the owner can read what every
            project does and decide which to keep, promote, or drop.
          </p>
        </header>

        <ProjectIndex rows={rows} />
      </div>
    </main>
  );
}
