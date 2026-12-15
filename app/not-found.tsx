import type { Metadata } from "next";
import { withBase } from "@/lib/basePath";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <main id="main">
      <div className="wrap nf">
        <p className="label">404, no such page</p>
        <h1>This page isn&rsquo;t in the dossier.</h1>
        <p>
          The address may have moved. Every project and its case study lives on the index.
        </p>
        <a className="case-link" href={withBase("/")}>
          Back to the index
          <span className="glyph" aria-hidden="true">
            &#8594;
          </span>
        </a>
      </div>
    </main>
  );
}
