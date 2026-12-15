"use client";

import { useMemo, useState } from "react";
import type { Category } from "@/src/content/types";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/categories";
import type { ProjectCard } from "@/lib/projectCards";
import { withBase } from "@/lib/basePath";

type Filter = "all" | Category;

export function ProjectFilter({ projects }: { projects: ProjectCard[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const base = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0])) as Record<Category, number>;
    for (const project of projects) base[project.category] += 1;
    return base;
  }, [projects]);

  const shown = useMemo(
    () => (filter === "all" ? projects : projects.filter((p) => p.category === filter)),
    [filter, projects],
  );

  return (
    <>
      <div className="filters" role="group" aria-label="Filter projects by category">
        <button
          type="button"
          className="chip"
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          All
          <span className="count">{projects.length}</span>
        </button>

        {CATEGORY_ORDER.map((category) =>
          counts[category] > 0 ? (
            <button
              key={category}
              type="button"
              className="chip"
              aria-pressed={filter === category}
              onClick={() => setFilter(category)}
            >
              {CATEGORY_LABELS[category]}
              <span className="count">{counts[category]}</span>
            </button>
          ) : null,
        )}

        <p className="filter-count" role="status" aria-live="polite">
          {shown.length} of {projects.length} projects
        </p>
      </div>

      <div className="proj-grid">
        {shown.map((project) => {
          const stack = project.stack.slice(0, 4);
          const extra = project.stack.length - stack.length;

          return (
            <a key={project.slug} className="proj" href={withBase(`/w/${project.slug}/`)}>
              <div className="proj-top">
                <span>{CATEGORY_LABELS[project.category]}</span>
                <span>{project.year}</span>
              </div>

              <h3>{project.displayName}</h3>
              <p className="proj-tag">{project.tagline}</p>

              <div className="proj-metrics">
                {project.metrics.map((metric) => (
                  <span key={metric.label}>
                    {metric.value}
                    <span className="u">{metric.label}</span>
                  </span>
                ))}
              </div>

              <p className="proj-stack">
                {stack.join(" / ")}
                {extra > 0 ? ` +${extra}` : ""}
              </p>

              <span className="glyph" aria-hidden="true">
                &rarr;
              </span>
            </a>
          );
        })}
      </div>
    </>
  );
}
