import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProject, projects } from "@/src/content/projects";
import { caseStudies } from "@/src/content/caseStudies";
import { categoryLabel } from "@/lib/categories";
import { withBase } from "@/lib/basePath";
import { existingFile, shotsFor } from "@/lib/shots";
import s from "./case.module.css";

export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(decodeURIComponent(slug));

  if (!project) return { title: "Project not found" };

  return {
    title: project.displayName,
    description: project.tagline,
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const project = getProject(decodeURIComponent(slug));

  if (!project) notFound();

  const study = caseStudies[project.slug];
  const shots = shotsFor(project.slug, project.shots);
  const video = existingFile(project.video);
  const hasShots = Boolean(video || shots.desktop || shots.mobile);

  const index = projects.findIndex((p) => p.slug === project.slug);
  const prev = index > 0 ? projects[index - 1] : undefined;
  const next = index >= 0 && index < projects.length - 1 ? projects[index + 1] : undefined;

  return (
    <main id="main" className={s.page}>
      <div className={s.top}>
        <a className={s.back} href={withBase("/#work")}>
          <span className={s.glyph} aria-hidden="true">
            &#8592;
          </span>
          Selected work
        </a>
      </div>

      <header className={s.head}>
        <p className={s.eyebrow}>
          <span>{categoryLabel(project.category)}</span>
          <span className={s.dot} aria-hidden="true">
            &middot;
          </span>
          <span>{project.year}</span>
        </p>

        <h1 className={s.title}>{project.displayName}</h1>
        <p className={s.tagline}>{project.whatItDoes ?? project.tagline}</p>

        {project.capabilities ? (
          <ul className={s.glance}>
            {project.capabilities.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}

        {project.live ? (
          <a className={s.liveLink} href={project.live} target="_blank" rel="noopener noreferrer">
            Open the live demo ↗
          </a>
        ) : null}

        <dl className={s.spec}>
          <div>
            <dt>Year</dt>
            <dd>{project.year}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{categoryLabel(project.category)}</dd>
          </div>
          <div>
            <dt>Stack</dt>
            <dd>{project.stack.join(", ")}</dd>
          </div>
          {project.context ? (
            <div>
              <dt>Context</dt>
              <dd>{project.context}</dd>
            </div>
          ) : null}
        </dl>
      </header>

      {project.metrics.length > 0 ? (
        <div className={s.metricsBand}>
          <ul className={s.metrics} aria-label="Key metrics">
            {project.metrics.map((metric) => (
              <li key={metric.label}>
                <p className={s.metricValue}>{metric.value}</p>
                <p className={s.metricLabel}>{metric.label}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {study ? (
        <div className={s.body}>
          <section className={s.row} aria-labelledby="section-overview">
            <p className={s.rowLabel}>Section 01</p>
            <div className={s.rowText}>
              <h2 id="section-overview">Overview</h2>
              <p className={s.prose}>{study.overview}</p>
            </div>
          </section>

          <section className={s.row} aria-labelledby="section-problem">
            <p className={s.rowLabel}>Section 02</p>
            <div className={s.rowText}>
              <h2 id="section-problem">Problem</h2>
              <p className={s.prose}>{study.problem}</p>
            </div>
          </section>

          <section className={s.row} aria-labelledby="section-approach">
            <p className={s.rowLabel}>Section 03</p>
            <div className={s.rowText}>
              <h2 id="section-approach">Approach</h2>
              <ol className={s.steps}>
                {study.approach.map((step) => (
                  <li key={step}>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className={s.row} aria-labelledby="section-results">
            <p className={s.rowLabel}>Section 04</p>
            <div className={s.rowText}>
              <h2 id="section-results">Results</h2>
              <table className={s.results}>
                <thead>
                  <tr>
                    <th scope="col">Value</th>
                    <th scope="col">Measure</th>
                    <th scope="col">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {study.results.map((result) => (
                    <tr key={`${result.value}-${result.label}`}>
                      <td className={s.value}>{result.value}</td>
                      <td className={s.measure}>{result.label}</td>
                      <td className={s.note}>{result.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={s.row} aria-labelledby="section-notes">
            <p className={s.rowLabel}>Section 05</p>
            <div className={s.rowText}>
              <h2 id="section-notes">What I&rsquo;d do differently</h2>
              <p className={s.prose}>{study.lessons}</p>
            </div>
          </section>
        </div>
      ) : null}

      {hasShots ? (
        <section className={s.gallery} aria-labelledby="gallery-label">
          <h2 id="gallery-label" className={s.galleryLabel}>
            The build
          </h2>
          <div
            className={
              (video || shots.desktop) && shots.mobile ? s.shots : `${s.shots} ${s.shotsSingle}`
            }
          >
            {video ? (
              <div className={`${s.shot} ${s.desktop}`}>
                <video
                  controls
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  poster={shots.desktop ? withBase(shots.desktop) : undefined}
                  aria-label={`${project.displayName} demo video`}
                >
                  <source src={withBase(video)} type="video/mp4" />
                </video>
              </div>
            ) : shots.desktop ? (
              <div className={`${s.shot} ${s.desktop}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBase(shots.desktop)}
                  alt={`${project.displayName} desktop interface`}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ) : null}

            {shots.mobile ? (
              <div className={`${s.shot} ${s.mobile}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBase(shots.mobile)}
                  alt={`${project.displayName} mobile interface`}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {prev || next ? (
        <nav
          className={prev && next ? s.nav : `${s.nav} ${s.navSingle}`}
          aria-label="Project navigation"
        >
          {prev ? (
            <a className={s.prev} href={withBase(`/w/${prev.slug}/`)}>
              <span className={s.dir}>Previous</span>
              <span className={s.name}>{prev.displayName}</span>
            </a>
          ) : null}

          {next ? (
            <a className={s.next} href={withBase(`/w/${next.slug}/`)}>
              <span className={s.dir}>Next</span>
              <span className={s.name}>{next.displayName}</span>
            </a>
          ) : null}
        </nav>
      ) : null}
    </main>
  );
}
