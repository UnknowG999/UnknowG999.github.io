import type { Profile } from "./types";

export const profile: Profile = {
  name: "Punyavee Phatthanapradit",
  headline: "Second-year Computer Engineering student at Chulalongkorn University. Builds data pipelines, realtime web apps and browser games. Looking for an internship.",
  location: "Bang Rak, Bangkok, Thailand",
  email: "6833170421@student.chula.ac.th",
  phone: "080-695-0860",
  github: "UnknowG999",
  githubUrl: "https://github.com/UnknowG999",
  education: {
    school: "Chulalongkorn University",
    degree: "B.Eng. Computer Engineering and Digital Technology",
    years: "2025 – 2029 (expected)",
    gpax: "3.38",
    coursework: [
      "Data Structures & Algorithms",
      "Database Systems",
      "Software Engineering",
      "Software Development Practice I–II",
      "Discrete Structures",
      "Digital Computer Logic",
    ],
  },
  activities: [
    {
      title: "POSN Computer Camp 1 & 2, Walailak University",
      detail:
        "Selected for Thailand's national Olympiad in Informatics pathway (2022–2024). Trained on algorithm selection, complexity analysis, and memory-aware optimisation.",
    },
  ],
  experience: [
    {
      company: "Soft Square Group",
      role: "Full-Stack Developer (Intern, then part-time)",
      location: "Bangkok, Thailand",
      period: "May 2026 – Present",
      bullets: [
        "Built full-stack web features for the company's ERP product, from the screen through the controller to the SQL query.",
        "Wrote C# and SQL Server in an existing codebase, under code review, matching the team's schema and conventions.",
        "Continued part-time after the internship, carrying ERP module work alongside a full second-year course load.",
      ],
    },
  ],
  skills: [
    {
      group: "Languages",
      items: ["TypeScript", "Python", "C", "C++", "JavaScript", "Java", "Luau", "C#", "SQL"],
    },
    {
      group: "Web & Frontend",
      items: ["Next.js (App Router)", "React 19", "Tailwind CSS v4", "CSS Modules", "Three.js / R3F"],
    },
    {
      group: "Data & Backend",
      items: ["pandas / pyarrow", "Parquet", "PostgreSQL", "Socket.IO", "YOLO (Ultralytics)", "Streamlit"],
    },
    {
      group: "Tooling",
      items: ["Git / GitHub", "Playwright", "Vitest", "pytest", "Docker", "Blender Python API", "Rojo"],
    },
  ],
  summary:
    "Second-year Computer Engineering student at Chulalongkorn University, looking for an internship. I build data pipelines, realtime web apps and browser games, and every claim on this site carries a test count, a captured screen or a measured number behind it.",
};
