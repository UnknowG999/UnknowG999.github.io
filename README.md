# Portfolio — Punyavee Phatthanapradit

Personal engineering portfolio and résumé for a second-year Computer Engineering student at
Chulalongkorn University.

**Live:** https://unknowg999.github.io

- A horizontal card deck: intro, selected work, full gallery, about.
- A filterable table of every project at `/projects/`.
- A one-page A4 résumé at `/resume/`, exported to PDF.
- Live demos of every runnable project, each deployed from its own repository.

Built with Next.js 15 (App Router, static export), TypeScript and Tailwind CSS v4, deployed to
GitHub Pages through GitHub Actions.

---

## Structure

```
app/
  page.tsx              home deck: four cards (intro, selected, gallery, about)
  projects/page.tsx     full project table with filters and sort
  w/[slug]/page.tsx     case study for one project
  resume/page.tsx       A4 sheet, print stylesheet is the source of truth
  pick/page.tsx         curation tool (noindex), used to choose what ships
src/
  content/projects.ts   every project: name, stack, metrics, tier, live link
  content/profile.ts    contact, education, experience, skills
  content/caseStudies.ts long-form write-up for the featured projects
  components/           header, footer, slide deck, picker, theme toggle
public/
  shots/<slug>/         screenshots, one folder per project
  resume/*.pdf          generated résumé
scripts/
  capture.mjs           re-shoot project screenshots with Playwright
  build-resume.mjs      render /resume/ and print it to PDF
  fill-shots.mjs        fill gaps from assets already in each project folder
  covers.mjs            generate typographic covers for projects with no UI
```

## Why it is built this way

- **One data file.** `src/content/projects.ts` is the only place project facts live. The deck,
  the table, the case studies and the résumé all read from it, so a number cannot drift between
  them.
- **Static export.** The whole site is prerendered HTML. No server, no runtime database, nothing
  to keep alive, and GitHub Pages hosts it for free.
- **Real screenshots.** Images come from the projects themselves, captured by a script rather
  than mocked up. If a capture fails, the card renders without an image instead of showing a
  broken frame.
- **Claims are checkable.** Every metric on a card maps to something in the project folder: a
  test count, a line count, a measured value. Anything that could not be verified was removed.

## Editing content

`src/content/projects.ts` — add or change a project:

```ts
{
  slug: "poker-arena",            // URL: /w/poker-arena/
  displayName: "Poker Arena",
  tagline: "…",
  whatItDoes: "…",                // one plain sentence
  capabilities: ["…", "…"],       // two short bullets shown on the case page
  evidence: "93 tests · 8 suites",
  tier: "gallery",                // "gallery" shows on the home deck
  featured: true,                 // appears in the "Selected work" card
  live: "https://…",              // optional, renders the Live demo button
  category: "game",               // web | game | data | 3d | tool
  year: "2026",
  stack: ["Next.js 16", "TypeScript"],
  metrics: [{ value: "93", label: "tests" }],
}
```

Set `hidden: true` to keep an entry in the file but out of the site.

`src/content/profile.ts` holds contact details, education, experience and skills. The résumé is
generated from it, so a change there reaches both the site and the PDF.

## Commands

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # static export to ./out
npm run capture   # re-shoot project screenshots (one dev server at a time)
npm run resume    # regenerate public/resume/*.pdf
```

## Deploy

Push to `main`. `.github/workflows/deploy.yml` builds the static export and publishes it to
GitHub Pages.

The workflow sets `NEXT_PUBLIC_BASE_PATH` automatically: a user site (`<user>.github.io`) is
served from `/`, a project site from `/<repo>/`.

## Résumé

`/resume/` is a real A4 document, not a screenshot. `scripts/build-resume.mjs` opens it in
Chromium with print emulation, measures the content height against one A4 page, and refuses to
write a PDF that spills onto a second page. Bullets are real text characters so applicant
tracking systems can parse them, and the contact line and each project title carry links.

## Demos

Every runnable project is deployed on its own from its own repository and linked from
`src/content/projects.ts` through the `live` field. No build output is vendored into this
repository, so the site never carries a copy of another project's source.

Checklist for adding a new project:

1. **Own repo, private by default.** Create `UnknowG999/<project>` as a private repository and
   push the project source there — never into this repository. Example:
   `github.com/UnknowG999/bauhaus-snake` (private).
2. **Deploy from the project folder** (for static or Vercel projects:
   `vercel deploy --prod --yes --name <lowercase-name>`) and put the production URL in `live`.
   Vercel project names must be lowercase; `.vercel/` stays ignored.
3. **Add an entry** in `src/content/projects.ts` — slug, copy, stack, metrics, `sourcePath`,
   `live`, plus `featured: true` for Selected work or `hidden: true` to keep it off the site.
4. **Screenshots only:** `public/shots/<slug>/desktop.png` (1440×900) and `mobile.png` (390×844).
5. Run `node scripts/check-paths.mjs && npm run build`, then push `main` — GitHub Actions
   publishes the static export to GitHub Pages.

## Notes

- No analytics, no cookies, no tracking.
- Theme is light or dark, chosen from the header, defaulting to the system preference.
- Type, colour and spacing tokens live in `app/globals.css` under `@theme`.
