import type { Project } from "./types";

export type CaseStudy = {
  /** 2–4 sentence framing: what the thing is and why it existed */
  overview: string;
  /** the constraint or failure that made it interesting */
  problem: string;
  /** concrete engineering decisions, strongest first */
  approach: string[];
  /** verified numbers and what they mean, never invent a number */
  results: { value: string; label: string; note: string }[];
  /** what I would do differently, recruiters read this as judgement */
  lessons: string;
};

export const caseStudies: Record<string, CaseStudy> = {
  "bkk-cctv-dsde": {
    overview:
      "A DSDE 2110403 team project that turned 61,319 frames from 100 Bangkok municipal cameras into hourly traffic counts, then into four written findings and a dashboard. The computer-vision model, the ROI annotation, the ETL and the four findings came from the rest of the team; I built the dashboard that presents them and the data contract it reads. Both sit on committed Parquet and CSV outputs, so every number shown can be regenerated from a repo commit.",
    problem:
      "Counts from different cameras do not compare. Each camera sees a different length of road at a different angle, so a busy junction can count lower than a quiet wide one, and ranking raw counts produced a wrong answer: the pair that looked like the strongest morning-to-evening swing turned out to have one camera that always sees more cars. Seven days of frames, one camera with no usable counts, 500 frames whose road area did not match the reference polygon, and 653 camera-hours with no counted frames made every headline number fragile.",
    approach: [
      "Divided each camera's hourly count by that camera's own paired-hour mean before computing the direction index (A − B) ÷ (A + B). Absolute counts across cameras carry the lens and the road-area size; the ratio of a camera to its own average does not, and it stopped camera 176 from winning a ranking it never deserved.",
      "Ranked direction findings on swing range plus how many days the sign repeated, then checked with 1,000 hour-label permutations inside each pair. One peak hour in a seven-day window is easy to get by chance; the same sign on 7 of 7 days is not.",
      "Tested the rain effect with leave-one-day-out reruns and a family-wise permutation that shuffled whole rain days across all 99 cameras at once. That accounts for picking the most extreme camera, and it cut six nominally significant cameras down to one.",
      "Built the dashboard against the committed outputs through a build script (`npm run data`) instead of querying anything live. A chart on the page and a table in the report come from the same CSV, so they cannot disagree, and a reader can check either against the commit that produced them.",
      "Reserved the accent colours for data states, so champagne marks structure and brass, sage and brick mean a series or a quality flag. Two themes share one layout, type scale and chart language, which stopped the light theme from becoming a second design.",
      "Applied theme and sidebar state from an inline script before first paint, and made the command palette search all 99 cameras. A reload never flashes the wrong theme, and camera detail is two keystrokes from any page instead of a map hunt.",
    ],
    results: [
      {
        value: "61,319",
        label: "images ingested",
        note: "Seven days of frames, 25–31 August 2026, 06:00–21:00, from 100 municipal cameras",
      },
      {
        value: "60,204",
        label: "frames counted",
        note: "The number the week overview and the hourly profiles are actually built on",
      },
      {
        value: "100",
        label: "cameras mapped",
        note: "Road-area polygons drawn for all 100; 99 had counts usable in the weekly analysis",
      },
      {
        value: "5",
        label: "dashboard views",
        note: "Week overview, camera map, per-camera detail, the four insights, and data provenance",
      },
      {
        value: "4",
        label: "published insights",
        note: "Each with a point estimate, a test and a written limitation",
      },
      {
        value: "63",
        label: "automated tests",
        note: "External data, ETL, quality freeze, coverage policy, ROI editor, pipeline, annotation, evaluation",
      },
    ],
    lessons:
      "The published counts are model predictions, not human counts: 40,802 frames were flagged for review and the numbers shipped anyway, which is defensible for a trend analysis and not defensible for a traffic study. The team's November baseline scored motorcycle recall at 16.4% and truck precision at 13.2%, and the later 98-image test set still put motorcycle recall at 48.3%, so the findings are questions about where to look next. I would put the review queue on the dashboard next, so a reader can see how much of a given chart is unreviewed instead of trusting the sample.",
  },

  PokerG: {
    overview:
      "Poker Arena is a Texas Hold'em table for two to six players that runs in the browser behind a four-character room code, with no sign-up and no real money. The interesting part is not the cards but the authority: the server owns the deck and the chips, so a disconnect, a stale timer and a client that lies all have to end at the same stack. I wrote the rules engine, the socket layer and the table UI, and kept the rules in a pure module the tests drive with a fixed deck.",
    problem:
      "Reconnection decides the whole design. A player can drop mid-hand, a cold Render instance can take ten seconds to wake, and a between-hands auto-deal timer can fire against a hand that already finished. Any client-side authority over cards or chips lets one of those paths duplicate a bet or leak a hole card. Rooms sit in process memory for 30 idle minutes, so recovery has to be rebuilt from server state, not from whatever the browser kept.",
    approach: [
      "Put the rules in `src/game/engine.ts` with no socket, database or React imports, and let tests inject a pre-shuffled deck. Deal order becomes deterministic, so side-pot and showdown cases are reproducible instead of probabilistic.",
      "Sent one `clientView(room, token)` projection per socket. Hole cards are the viewer's own or revealed at showdown, and the deck never leaves the server; `view.test.ts` asserts exactly that, which is the only cheap check for a leak the UI never shows.",
      "Validated settings in a single `applyRoomSettings()` that both the UI and the socket layer import. Type and enum errors are rejected, numbers are clamped, the small blind is always floor(BB÷2) and BB stays at or below chips÷10, so the two sides cannot drift apart.",
      "Built pots from each player's `totalBet` and refunded the uncalled excess before splitting. Side pots and the odd chip going to the first seat in order are the details players notice immediately when they are wrong, so `engine.test.ts` covers them directly.",
      "On reconnect the client sends its session token to `rejoin` and polls `/api/health` while a sleeping host wakes, then rebuilds the table from the room. The browser never replays its own bets, which is what keeps chip totals honest across a dropped connection.",
      "Gave the bot 400 Monte-Carlo equity samples against random opponents and compared that figure to `call ÷ (pot + call)`, with a hash of the player id tilting the margin slightly. Bots that fold to the same price every time are boring, and bots that see opponents' cards are not poker. An expired turn timer checks when a check is free and folds otherwise, never auto-calls.",
    ],
    results: [
      {
        value: "93",
        label: "tests across 9 suites",
        note: "Engine, evaluator, odds, bot, rooms, view, stats and deck",
      },
      {
        value: "4,752",
        label: "lines of TypeScript",
        note: "Engine plus socket layer plus table UI, no game framework",
      },
      {
        value: "2–6",
        label: "concurrent players",
        note: "Six is the seat cap; heads-up uses its own position naming and blind order",
      },
      {
        value: "400",
        label: "equity samples per bot decision",
        note: "Enough to separate a call from a fold without stalling the turn timer",
      },
      {
        value: "200",
        label: "settings combinations per property test",
        note: "Every run proves the sanitiser clamps or rejects all of them, on both sides",
      },
    ],
    lessons:
      "Rooms are a Map in process memory, so a deploy or a crash drops every table, and only aggregate per-player stats reach Postgres; there is no hand log at all, which makes a disputed pot impossible to settle after the fact. The bot compares equity to price with no model of who is betting, so it pays off tight players too often. The shuffle is crypto-random and not recorded, so replaying a hand would need a logged deck order first, and that is the change I would make before adding any persistence.",
  },

  Kortex: {
    overview:
      "Kortex is a ten-section marketing page for a fictional AI engineering platform, shipped as one static route. The stack is Next.js 15.5, Tailwind v4 and `motion`, and the effect components (marquee, meteors, spotlight card, typewriter terminal, number ticker, border beam) are written in the repo instead of installed from a UI kit. I built the layout, the motion primitives and the Playwright script that gates them, and treated the page as a test target rather than a picture.",
    problem:
      "A page that is mostly animation is hard to verify. Ten sections across three breakpoints is thirty layouts where a marquee, a spotlight or a floating navbar can push the document a few pixels wider than the viewport, and a full-page screenshot hides it because only one section is guilty. A console error from a client component stays invisible until something actually mounts it. With no component kit to inherit, every shared behaviour had to be written and then proved rather than assumed.",
    approach: [
      "Wrote the effect components locally under `components/magic` instead of adding a kit. Each one is the minimum a section needs, which kept first-load JS at about 206 kB on a static prerender and left no third-party component to fight when the design changed.",
      "Kept every string, price and FAQ answer in `src/lib/content.ts` and had the sections read from it. Copy edits and pricing changes are one file, and no two sections can quietly disagree about the product.",
      "Split motion by job: CSS keyframes for the marquees, gradient text and meteors, `motion` for scroll reveal. Both are disabled under `prefers-reduced-motion`, with `reducedMotion=\"user\"` on the provider, because an effect that only exists to move is not worth a motion-sickness cost.",
      "Made `verify.mjs` the gate rather than a screenshot tool. It clicks Monthly and asserts $29, opens a named FAQ and checks `data-state=\"open\"`, opens the mobile menu and closes it with Escape, reads the header's computed position, and fails the run on any console error or horizontal overflow at 1440 and 390.",
      "Built the navbar as one element that morphs into a floating pill on scroll, with a separate blurred sheet on mobile. Two nav implementations drift apart within a week; one element with a scroll threshold does not.",
      "Used Radix for the accordion and `cva` for button variants, and took everything visual from Tailwind v4 theme tokens in `globals.css`. The palette stays a short list of variables instead of a spread of arbitrary hex values across twenty components.",
    ],
    results: [
      {
        value: "20",
        label: "captured states",
        note: "Desktop, tablet and mobile hero, each section, mobile menu and a reduced-motion pass",
      },
      {
        value: "2,971",
        label: "lines, 22 components",
        note: "Sections, effect primitives and three UI pieces, plus the Playwright script",
      },
      {
        value: "206 kB",
        label: "first-load JS",
        note: "Static prerender, with the motion library as the largest single dependency",
      },
      {
        value: "10",
        label: "sections on one route",
        note: "Navbar, hero, logos, features, how it works, observability, testimonials, pricing, FAQ, CTA",
      },
      {
        value: "0",
        label: "UI component kits",
        note: "Radix primitives and a `cva` button only; every visual component is in the repo",
      },
    ],
    lessons:
      "`verify.mjs` asserts that things exist and behave, not how they look, so a spacing or weight regression passes it green; I did not add a pixel baseline, and that is the gap in the claim that the page is verified. The content is fictional, which means the numbers and testimonials on it prove nothing about conversion, and the testimonial marquee is decoration dressed as evidence. The spotlight and meteor effects are pointer and keyframe tricks that I checked at 390px and not at 320px.",
  },

  Meridian: {
    overview:
      "Meridian is a landing page for a fictional edge-computing network, built around a globe you can drag, hover and fly into. The globe carries the argument rather than sitting behind it: scrolling moves the camera between three chapters, and clicking a city flies there and highlights its routes. I built the scene in React Three Fiber with a custom camera rig, and the page still reads as text when WebGL is unavailable.",
    problem:
      "The camera had two owners. Scroll picks a chapter target and the pointer drags the same camera, so `OrbitControls` and a tween fight each frame: the drag wins, then the tween snaps back. On a phone the drag is worse, because a canvas that captures touch stops the page from scrolling at all. All of it also has to fit a frame budget on a mid-range phone while bloom and a 10,000-point sphere compete for it.",
    approach: [
      "Replaced `OrbitControls` with a spherical rig holding theta, phi and radius plus damped goal values. Scroll targets and drag both write goals and the rig interpolates, so a drag no longer has to disable the chapter system. Theta is unwrapped to the shorter arc, so a chapter change spins the short way instead of taking the long way round.",
      "Drew the sphere as a 10,000-point Fibonacci distribution in one `Points` buffer with per-vertex colours: one draw call, no texture, no geometry to load. Uniform density is a deliberate compromise, since there is no coastline data to fetch, and the cost is that the globe has no continents.",
      "Built all 13 arcs as `QuadraticBezierCurve3` lines and moved every travelling packet with one instanced mesh. Thirteen animated lights cost a matrix write per frame each, not thirteen separate meshes.",
      "Kept one fixed canvas behind a scrolling content layer set to `pointer-events-none`, with buttons and links opting back in through `pointer-events-auto`. Dragging works over the copy without a wrapper element swallowing the click.",
      "Cut the mobile path rather than the idea: 4,200 points instead of 10,000, dpr capped at 1.5 instead of 1.75, bloom and vignette skipped, drag disabled so the page still scrolls, and the canvas translated up under a bottom scrim to keep text legible.",
      "Stopped rendering when the canvas leaves the viewport with `frameloop=\"never\"` and mounted it lazily with `ssr: false`, then repeated the region data as real buttons and text below the fold. The network stays readable, and keyboard-reachable, without WebGL.",
    ],
    results: [
      {
        value: "11",
        label: "regions · 13 arcs",
        note: "Lat/long data in `regions.ts`; adding a region puts it on the globe and in the panel",
      },
      {
        value: "10k",
        label: "point globe (spherical Fibonacci)",
        note: "One buffer and one draw call, coloured on a three-stop gradient",
      },
      {
        value: "4,200",
        label: "points on mobile",
        note: "With dpr capped at 1.5, bloom off and drag disabled",
      },
      {
        value: "1.75",
        label: "dpr cap on desktop",
        note: "The scene renders below native pixel density on purpose, before bloom is applied",
      },
      {
        value: "2,135",
        label: "lines",
        note: "Scene, rig, arcs, markers and the DOM chapters, excluding data and styles",
      },
    ],
    lessons:
      "The rig is only proved by a Playwright smoke test that drags, selects a region and watches for console errors and overflow; I never measured frame time on a real phone, so the mobile numbers describe the settings rather than a profile. The uniform point sphere reads as an abstract wireframe instead of a map, and the arcs do most of the work of making it recognisable. If I rebuilt it, I would ship a coarse land mask as a compressed bitmap and add a frame-time probe to the verify script instead of trusting the caps.",
  },
};

export type CaseStudyProject = Project & { caseStudy?: CaseStudy };
