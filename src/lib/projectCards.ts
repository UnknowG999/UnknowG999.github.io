import type { Category, Metric, Project } from "@/src/content/types";

/** The serialisable slice of a project the filter grid needs. */
export type ProjectCard = {
  slug: string;
  displayName: string;
  tagline: string;
  category: Category;
  year: string;
  metrics: Metric[];
  stack: string[];
};

export function toCard(project: Project): ProjectCard {
  return {
    slug: project.slug,
    displayName: project.displayName,
    tagline: project.tagline,
    category: project.category,
    year: project.year,
    metrics: project.metrics.slice(0, 2),
    stack: project.stack,
  };
}
