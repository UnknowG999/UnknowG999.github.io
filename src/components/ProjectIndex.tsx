"use client";

import { useMemo, useState } from "react";
import type { Category } from "@/src/content/types";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/categories";
import { withBase } from "@/lib/basePath";
import s from "./ProjectIndex.module.css";

export type IndexRow = {
  slug: string;
  name: string;
  what: string;
  evidence: string;
  category: Category;
  categoryLabel: string;
  year: string;
  stack: string[];
  gallery: boolean;
};

type Filter = "all" | Category;
type SortKey = "year" | "name";

/** "Next.js 16, TypeScript, Socket.IO +2" */
function stackLine(stack: string[]): string {
  const shown = stack.slice(0, 3);
  const rest = stack.length - shown.length;
  return rest > 0 ? `${shown.join(", ")} +${rest}` : shown.join(", ");
}

export function ProjectIndex({ rows }: { rows: IndexRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<SortKey>("year");
  const [galleryOnly, setGalleryOnly] = useState(false);

  const counts = useMemo(() => {
    const base = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0])) as Record<Category, number>;
    for (const row of rows) base[row.category] += 1;
    return base;
  }, [rows]);

  const galleryCount = useMemo(() => rows.filter((row) => row.gallery).length, [rows]);

  const shown = useMemo(() => {
    const list = rows.filter(
      (row) => (filter === "all" || row.category === filter) && (!galleryOnly || row.gallery),
    );

    return list.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "en");
      // newest first, name as the tie-break so a shared year is still ordered
      return b.year.localeCompare(a.year, "en") || a.name.localeCompare(b.name, "en");
    });
  }, [rows, filter, galleryOnly, sort]);

  return (
    <div className={s.index}>
      <div className={s.controls}>
        <div className={s.chips} role="group" aria-label="Filter by category">
          <button
            type="button"
            className={s.chip}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All
            <span className={s.chipCount}>{rows.length}</span>
          </button>

          {CATEGORY_ORDER.map((category) =>
            counts[category] > 0 ? (
              <button
                key={category}
                type="button"
                className={s.chip}
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {CATEGORY_LABELS[category]}
                <span className={s.chipCount}>{counts[category]}</span>
              </button>
            ) : null,
          )}
        </div>

        <button
          type="button"
          className={`${s.chip} ${s.galleryChip}`}
          aria-pressed={galleryOnly}
          disabled={galleryCount === 0}
          title={
            galleryCount === 0
              ? "No project is in the gallery tier yet"
              : "Show only the projects with a gallery block on the home page"
          }
          onClick={() => setGalleryOnly((value) => !value)}
        >
          <span className={s.chipDot} aria-hidden="true" />
          Gallery only
          <span className={s.chipCount}>({galleryCount})</span>
        </button>

        <div className={s.sort}>
          <label className={s.sortLabel} htmlFor="index-sort">
            Sort
          </label>
          <select
            id="index-sort"
            className={s.select}
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
          >
            <option value="year">Year, newest</option>
            <option value="name">Name, A to Z</option>
          </select>
        </div>

        <p className={s.count} role="status" aria-live="polite">
          {shown.length} of {rows.length}
        </p>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className={s.srOnly}>
            Index of every project: number, name, what it does, evidence, and stack.
          </caption>

          <thead>
            <tr>
              <th scope="col" className={`${s.colNum} ${s.cellNum}`}>
                #
              </th>
              <th scope="col" className={s.colProj}>
                Project
              </th>
              <th scope="col" className={s.colWhat}>
                What it does
              </th>
              <th scope="col" className={s.colEvidence}>
                Evidence
              </th>
              <th scope="col" className={s.colStack}>
                Built with
              </th>
              <th scope="col" className={`${s.colGal} ${s.cellGal}`}>
                Gallery?
              </th>
            </tr>
          </thead>

          <tbody>
            {shown.map((row, index) => (
              <tr key={row.slug} className={s.row}>
                <td className={`${s.num} ${s.cellNum}`} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </td>

                <th scope="row" className={s.cellProj}>
                  <a className={s.name} href={withBase(`/w/${row.slug}/`)}>
                    {row.name}
                  </a>
                  <span className={s.meta}>
                    {row.categoryLabel} · {row.year}
                  </span>
                </th>

                <td className={s.cellWhat}>{row.what}</td>

                <td className={s.cellEvidence}>
                  <span className={s.mobileLabel}>Evidence</span>
                  {row.evidence}
                </td>

                <td className={s.cellStack}>
                  <span className={s.mobileLabel}>Built with</span>
                  {stackLine(row.stack)}
                </td>

                <td className={s.cellGal}>
                  <span
                    className={row.gallery ? `${s.dot} ${s.dotOn}` : s.dot}
                    title={row.gallery ? "In the home-page gallery" : "Index only"}
                  >
                    <span className={s.srOnly}>
                      {row.gallery ? "In the home-page gallery" : "Index only"}
                    </span>
                  </span>
                </td>
              </tr>
            ))}

            {shown.length === 0 ? (
              <tr>
                <td className={s.empty} colSpan={6}>
                  No project matches this combination.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
