export type Category = "web" | "game" | "data" | "3d" | "tool";

export type Metric = { label: string; value: string };

export type Project = {
  /** folder name on disk, also the URL slug */
  slug: string;
  /** formal name shown on the site */
  displayName: string;
  tagline: string;
  /** short bullets: what it does and what for. Rendered instead of the paragraph. */
  capabilities?: string[];
  /** plain-language "what it actually does", one sentence, for the index table */
  whatItDoes?: string;
  /** short proof line for the index table: the single strongest fact */
  evidence?: string;
  /** gallery = large visual block on the home page; index = table only */
  tier?: "gallery" | "index";
  category: Category;
  year: string;
  featured?: boolean;
  stack: string[];
  /** only real, verifiable numbers */
  metrics: Metric[];
  /** honest framing for team / course work */
  context?: string;
  /** absolute path on this machine, used by scripts/capture.mjs */
  sourcePath?: string;
  /** how to start it for screenshots */
  devCmd?: string;
  devPort?: number;
  /** live demo, if the project is actually deployed */
  live?: string;
  /** short note shown when there is no live link (why it needs a server, etc.) */
  note?: string;
  /** local screenshot folder under /public/shots/<slug>/ */
  shots?: { desktop?: string; mobile?: string };
  /** short demo video under /public (mp4), shown on the case page when it exists */
  video?: string;
  /** keep in data but hide from the grid */
  hidden?: boolean;
};

export type Profile = {
  name: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  github: string;
  githubUrl: string;
  education: {
    school: string;
    degree: string;
    years: string;
    gpax: string;
    coursework: string[];
  };
  experience: {
    company: string;
    role: string;
    location: string;
    period: string;
    bullets: string[];
  }[];
  activities: { title: string; detail: string }[];
  skills: { group: string; items: string[] }[];
  summary: string;
};
