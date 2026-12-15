import type { Metadata } from "next";
import "./resume.css";
import { profile } from "@/src/content/profile";

export const metadata: Metadata = {
  title: "Résumé",
  description:
    "One-page résumé: Chulalongkorn University Computer Engineering, full-stack development, data pipelines, web systems.",
};

// Numbers come from src/content/projects.ts so the PDF and the site agree.
const selectedProjects = [
  {
    slug: "bkk-cctv-dsde",
    name: "Bangkok Urban Traffic Intelligence",
    year: "2026",
    what: "100 municipal CCTV cameras turned into an hourly traffic dataset.",
    stack: "Python 3.13 · pandas / pyarrow · YOLO26s · Streamlit · Next.js 16 · pytest",
    bullets: [
      "Built the BI dashboard that presents the team's four published insights (DSDE 2110403).",
      "Read 61,319 collected images across 100 cameras as an hourly traffic series a reader can audit.",
      "Kept the dashboard on committed Parquet outputs, covered by the team's 63 pytest checks.",
    ],
  },
  {
    slug: "PokerG",
    name: "Poker Arena: Realtime Card Platform",
    year: "2026",
    what: "Server-authoritative Texas Hold'em for 2-6 players.",
    stack: "Next.js 16 · TypeScript · Socket.IO · Neon Postgres · Vitest",
    bullets: [
      "Wrote the rules engine, socket layer and table UI across 4,752 lines of TypeScript.",
      "Pinned hand evaluation, side pots and turn order with 93 tests in 8 suites before any UI work.",
      "Made the server the only authority over deck and chips in Socket.IO, so a reconnect cannot duplicate a bet.",
    ],
  },
  {
    slug: "smartdesklight",
    name: "Smart Desk Light: ESP32 Platform",
    year: "2026",
    what: "A lamp that measures its own room and reports it. Team project.",
    stack: "ESP32 · PlatformIO · FreeRTOS · MQTT / EMQX · PostgreSQL · Next.js 16",
    bullets: [
      "Built the Next.js dashboard that charts the team's ESP32 telemetry over MQTT and Postgres.",
      "Wrote the 30-minute soak test and kept the pipeline green across 7 test suites.",
    ],
  },
  {
    slug: "spa-booking",
    name: "Spa Booking System",
    year: "2026",
    what: "Customers book a slot, staff manage the day. Team course project.",
    stack: "Next.js 16 · React 19 · MUI 7 · Redux Toolkit · Express 5 · Mongoose · JWT",
    bullets: [
      "Built the client across 15 routes and 5,983 lines of Next.js with Material UI and Redux Toolkit.",
      "Wired a JWT-protected Express API with 5 Mongoose models across 23 REST operations.",
    ],
  },
];

const skillLabels: Record<string, string> = {
  Languages: "Languages",
  "Web & Frontend": "Web",
  "Data & Backend": "Data & Backend",
  Tooling: "Tooling",
};

export default function ResumePage() {
  return (
    <div className="resume-wrap">
      <div className="resume-chrome">
        <p className="resume-chrome-label" aria-hidden="true">Résumé · A4 · one page</p>
        <a className="resume-chrome-link" href="./Punyavee-Phatthanapradit-Resume.pdf">
          Download PDF
        </a>
      </div>

      <main id="main" className="resume-sheet">
        <header className="r-head">
          <h1 className="r-name">{profile.name}</h1>
          <p className="r-tagline">Second-year Computer Engineering student · data pipelines, web apps, games · looking for an internship</p>
          <p className="r-contact">
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <span className="r-dot">|</span>
            <a href={`tel:${profile.phone.replace(/-/g, "")}`}>{profile.phone}</a>
            <span className="r-dot">|</span>
            <a href={profile.githubUrl} className="r-nowrap">
              github.com/{profile.github}
            </a>
            <span className="r-dot">|</span>
            <a href="https://unknowg999.github.io" className="r-nowrap">
              unknowg999.github.io
            </a>
          </p>
        </header>

        <section className="r-sec">
          <h2 className="r-sec-head">Education</h2>
          <div className="r-entry">
            <div className="r-row">
              <p className="r-entry-title">{profile.education.school}</p>
              <p className="r-when">{profile.education.years}</p>
            </div>
            <div className="r-row">
              <p className="r-entry-sub">{profile.education.degree}</p>
              <p className="r-when">GPAX {profile.education.gpax}</p>
            </div>
            <p className="r-detail">
              <span className="r-detail-label">Relevant coursework</span>{" "}
              <span>{profile.education.coursework.join(", ")}</span>
            </p>
          </div>
        </section>

        <section className="r-sec">
          <h2 className="r-sec-head">Experience</h2>
          {profile.experience.map((job) => (
            <article className="r-entry" key={job.company}>
              <div className="r-row">
                <p className="r-entry-title">{job.company}</p>
                <p className="r-when">{job.period}</p>
              </div>
              <div className="r-row">
                <p className="r-entry-sub">
                  {job.role}, {job.location}
                </p>
              </div>
              <ul className="r-bullets">
                {job.bullets.map((bullet) => (
                  <li key={bullet}>{"• "}{bullet}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="r-sec">
          <div className="r-sec-row">
            <h2 className="r-sec-head">Projects</h2>
            <a className="r-sec-note" href="https://unknowg999.github.io">
              Case studies and screenshots: unknowg999.github.io
            </a>
          </div>
          {selectedProjects.map((project) => (
            <article className="r-entry" key={project.name}>
              <div className="r-row">
                <p className="r-entry-title">
                  <a
                    href={`https://unknowg999.github.io/w/${project.slug}/`}
                    className="r-title-link"
                  >
                    {project.name}
                  </a>
                  <span className="r-arrow"> ↗</span>
                </p>
                <p className="r-when">{project.year}</p>
              </div>
              <p className="r-stack">{project.stack}</p>
              <p className="r-entry-sub">{project.what}</p>
              <ul className="r-bullets">
                {project.bullets.map((bullet) => (
                  <li key={bullet}>{"• "}{bullet}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="r-sec">
          <h2 className="r-sec-head">Technical Skills</h2>
          <dl className="r-skills">
            {profile.skills.map((group) => (
              <div className="r-skill-row" key={group.group}>
                <dt>{skillLabels[group.group] ?? group.group}</dt>
                <dd>{group.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="r-sec">
          <h2 className="r-sec-head">Activities</h2>
          <p className="r-activity">
            <span className="r-activity-title">
              POSN Computer Camps 1 &amp; 2, Walailak University
            </span>
            <span className="r-activity-when"> · 2022-2024</span>
            <span className="r-activity-detail">
              {" "}
              · Thailand&rsquo;s national Olympiad in Informatics pathway.
            </span>
          </p>
        </section>
      </main>
    </div>
  );
}
