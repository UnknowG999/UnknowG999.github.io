import type { Metadata } from "next";
import Link from "next/link";
import { profile } from "@/src/content/profile";
import { visibleProjects } from "@/src/content/projects";
import { withBase } from "@/lib/basePath";
import { shotsFor } from "@/lib/shots";
import { SlideDeck } from "@/components/SlideDeck";
import s from "./home.module.css";

export const metadata: Metadata = {
  description: profile.summary,
};

const featured = visibleProjects.filter((p) => p.featured);
const gallery = visibleProjects.filter((p) => !p.featured);

const labels = ["Intro", "Selected", "Gallery", "About"];

const TECH = [
  "TypeScript",
  "Python",
  "Next.js 16",
  "React 19",
  "PostgreSQL",
  "Socket.IO",
  "ESP32",
  "FreeRTOS",
  "Three.js",
  "Tailwind v4",
  "Vitest",
  "Playwright",
  "Docker",
  "Blender",
];

function Card({ project }: { project: (typeof visibleProjects)[number] }) {
  const shot = shotsFor(project.slug, project.shots).desktop;
  const href = withBase(`/w/${project.slug}/`);

  return (
    <article className={s.card}>
      <Link href={href} className={s.cardHit}>
        {shot ? (
          <span className={s.cardMedia}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBase(shot)} alt="" loading="lazy" decoding="async" />
          </span>
        ) : null}

        <span className={s.cardBody}>
          <span className={s.cardName}>{project.displayName}</span>
          <p className={s.cardWhat}>{project.whatItDoes ?? project.tagline}</p>
          <ul className={s.tags}>
            {project.stack.slice(0, 3).map((item) => (
              <li key={item}>
                {item}
              </li>
            ))}
          </ul>
        </span>
      </Link>

      {project.live ? (
        <a
          className={s.live}
          href={project.live}
          target="_blank"
          rel="noopener noreferrer"
        >
          Live demo
          <span aria-hidden="true">↗</span>
        </a>
      ) : null}
    </article>
  );
}

function SlideTop({ id, left, right }: { id?: string; left: string; right: string }) {
  return (
    <div className={s.slideTop}>
      {id ? (
        <h2 id={id} className={s.slideTitle}>
          {left}
        </h2>
      ) : (
        <span>{left}</span>
      )}
      <span>{right}</span>
    </div>
  );
}

export default function HomePage() {
  return (
    <main id="main" className={s.deck}>
      <SlideDeck labels={labels}>
        <section className={s.slide} data-slide aria-labelledby="intro">
          <SlideTop id="intro" left="Portfolio" right="2026" />

          <div className={s.heroBody}>
            <h1 id="intro" className={s.name}>
              <span>Punyavee</span>
              <span className={s.indent}>Phatthanapradit</span>
            </h1>

            <p className={s.oneLiner}>
              Second-year Computer Engineering student at Chulalongkorn University. I build
              data pipelines, realtime web apps and browser games, and I am looking for an
              internship.
            </p>

            <nav className={s.heroLinks} aria-label="Links">
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
                GitHub ↗
              </a>
              <a href={`mailto:${profile.email}`}>Email →</a>
              <a
                className={s.accent}
                href={withBase("/resume/Punyavee-Phatthanapradit-Resume.pdf")}
                download
              >
                Résumé ↓
              </a>
              <span className={s.status}>
                <span className={s.statusDot} aria-hidden="true" />
                Looking for an internship
              </span>
            </nav>
          </div>

          <div className={s.marquee} aria-hidden="true">
            <div className={s.marqueeTrack}>
              {[...TECH, ...TECH].map((item, i) => (
                <span key={`${item}-${i}`} className={s.marqueeItem}>
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className={s.slide} data-slide aria-labelledby="selected">
          <SlideTop id="work" left="Selected work" right={`${featured.length} featured`} />

          <div className={s.cards}>
            {featured.map((project) => (
              <Card key={project.slug} project={project} />
            ))}
          </div>
        </section>

        <section className={s.slide} data-slide aria-labelledby="gallery">
          <SlideTop id="gallery" left="Gallery" right={`${gallery.length} projects`} />

          <div className={s.cards}>
            {gallery.map((project) => (
              <Card key={project.slug} project={project} />
            ))}
          </div>
        </section>

        <section className={s.slide} data-slide aria-labelledby="about">
          <SlideTop id="about" left="About" right={`GPAX ${profile.education.gpax}`} />

          <div className={s.aboutGrid}>
            <div>
              <div className={s.prose}>
                <p>
                  Second-year <strong>Computer Engineering</strong> student at Chulalongkorn
                  University, admitted 2025. I care about work that can be checked: tests,
                  numbers, and code someone else can pick up next week.
                </p>
                <p>
                  I use AI assistants the way I use a compiler, for boilerplate and second
                  opinions. Every claim here is backed by a test count, a captured screen, or a
                  number I can point to.
                </p>
              </div>

              <h3 className={s.blockHead}>Education</h3>

              <div className={s.eduBlock}>
                <p className={s.eduSchool}>{profile.education.school}</p>
                <p className={s.eduDegree}>{profile.education.degree}</p>
                <p className={s.eduMeta}>
                  {profile.education.years} · GPAX {profile.education.gpax}
                </p>
                <p className={s.eduCourses}>{profile.education.coursework.join(" · ")}</p>
              </div>

              <h3 id="contact" className={s.blockHead}>
                Contact
              </h3>

              <a className={s.mail} href={`mailto:${profile.email}`}>
                {profile.email}
              </a>

              <p className={s.contactMeta}>
                <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
                  github.com/{profile.github}
                </a>
                <a href={`tel:${profile.phone.replace(/-/g, "")}`}>{profile.phone}</a>
                <a href={withBase("/resume/")}>Résumé page →</a>
              </p>
            </div>

            <div>
              <h3 id="experience" className={s.blockHeadFirst}>
                Experience
              </h3>

              {profile.experience.map((job) => (
                <article className={s.job} key={job.company}>
                  <p className={s.jobWhen}>{job.period}</p>
                  <div>
                    <p className={s.jobTitle}>
                      {job.company} <span className={s.jobRole}>· {job.role}</span>
                    </p>
                    <ul className={s.jobList}>
                      {job.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}

              <article className={s.job}>
                <p className={s.jobWhen}>2022 to 2024</p>
                <div>
                  <p className={s.jobTitle}>POSN Computer Camps 1 &amp; 2</p>
                  <p className={s.jobRole}>Walailak University · Thailand Olympiad in Informatics</p>
                </div>
              </article>
            </div>
          </div>
        </section>
      </SlideDeck>
    </main>
  );
}
