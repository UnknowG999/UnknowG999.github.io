"use client";

import { useEffect, useMemo, useState } from "react";
import { withBase } from "@/lib/basePath";
import s from "./Picker.module.css";

export type PickItem = {
  slug: string;
  name: string;
  what: string;
  evidence: string;
  category: string;
  year: string;
  stack: string[];
  tier: "gallery" | "index";
  featured: boolean;
  shot?: string;
  recommended: boolean;
};

type Choice = "featured" | "gallery" | "index" | "hidden";

const STORAGE_KEY = "portfolio-picks";

const levels: { id: Choice; label: string; hint: string }[] = [
  { id: "featured", label: "Featured", hint: "การ์ดใหญ่บนสุด" },
  { id: "gallery", label: "Gallery", hint: "การ์ดมีรูป" },
  { id: "index", label: "Index", hint: "อยู่ในตารางเท่านั้น" },
  { id: "hidden", label: "ซ่อน", hint: "ไม่ขึ้นเว็บ" },
];

export function Picker({ items, categories }: { items: PickItem[]; categories: string[] }) {
  const initial = useMemo(() => {
    const map: Record<string, Choice> = {};
    items.forEach((item) => {
      map[item.slug] = item.featured ? "featured" : item.tier === "gallery" ? "gallery" : "index";
    });
    return map;
  }, [items]);

  const [picks, setPicks] = useState<Record<string, Choice>>(initial);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<"all" | "undecided" | "recommended">("all");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setPicks({ ...initial, ...JSON.parse(raw) });
    } catch {
      /* first visit */
    }
  }, [initial]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(picks));
    } catch {
      /* private mode */
    }
  }, [picks]);

  const counts = useMemo(() => {
    const out = { featured: 0, gallery: 0, index: 0, hidden: 0 } as Record<Choice, number>;
    Object.values(picks).forEach((choice) => {
      out[choice] += 1;
    });
    return out;
  }, [picks]);

  const visible = items.filter((item) => {
    if (filter !== "all" && item.category !== filter) return false;
    if (only === "recommended" && !item.recommended) return false;
    if (only === "undecided" && picks[item.slug] !== "index") return false;
    if (query.trim()) {
      const haystack = `${item.name} ${item.what} ${item.stack.join(" ")} ${item.slug}`.toLowerCase();
      if (!haystack.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  const snippet = useMemo(() => {
    const lines: string[] = [];
    items.forEach((item) => {
      const choice = picks[item.slug];
      const wasFeatured = item.featured;
      const wasTier = item.tier;
      const featured = choice === "featured";
      const tier = choice === "hidden" ? wasTier : choice === "featured" ? "gallery" : choice;
      const hidden = choice === "hidden";
      if (featured === wasFeatured && tier === wasTier && !hidden) return;
      lines.push(
        `  { slug: "${item.slug}", featured: ${featured}, tier: "${tier}"${hidden ? ", hidden: true" : ""} },`,
      );
    });
    return lines.length ? `[\n${lines.join("\n")}\n]` : "// ยังไม่มีการเปลี่ยนจากของเดิม";
  }, [items, picks]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={s.wrap}>
      <header className={s.head}>
        <div>
          <p className={s.kicker}>Curation</p>
          <h1 className={s.title}>เลือกงานที่จะขึ้นพอร์ต</h1>
          <p className={s.lede}>
            ทุกงานในเครื่องอยู่หน้านี้ กดเลือกได้ 4 ระดับ ระบบจำค่าไว้ในเครื่องคุณ
            พอเลือกเสร็จกดปุ่มด้านขวาแล้วส่งข้อความกลับมา
          </p>
        </div>

        <div className={s.summary}>
          <div className={s.countRow}>
            <span className={s.countFeatured}>{counts.featured}</span>
            <span className={s.countLabel}>featured</span>
            <span className={s.count}>{counts.gallery}</span>
            <span className={s.countLabel}>gallery</span>
            <span className={s.count}>{counts.index}</span>
            <span className={s.countLabel}>index</span>
            <span className={s.count}>{counts.hidden}</span>
            <span className={s.countLabel}>hidden</span>
          </div>
          <button type="button" className={s.copyBtn} onClick={copy}>
            {copied ? "คัดลอกแล้ว ✓" : "คัดลอกผลเลือก"}
          </button>
        </div>
      </header>

      <div className={s.toolbar}>
        <div className={s.chips}>
          <button
            type="button"
            className={filter === "all" ? s.chipOn : s.chip}
            onClick={() => setFilter("all")}
          >
            ทั้งหมด {items.length}
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={filter === category ? s.chipOn : s.chip}
              onClick={() => setFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <input
          type="search"
          className={s.search}
          placeholder="ค้นหา เช่น blackjack, poker, esp32"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="ค้นหาโปรเจกต์"
        />

        <div className={s.chips}>
          <button
            type="button"
            className={only === "all" ? s.chipOn : s.chip}
            onClick={() => setOnly("all")}
          >
            ดูทั้งหมด
          </button>
          <button
            type="button"
            className={only === "recommended" ? s.chipOn : s.chip}
            onClick={() => setOnly("recommended")}
          >
            ที่ผมแนะนำ
          </button>
          <button
            type="button"
            className={only === "undecided" ? s.chipOn : s.chip}
            onClick={() => setOnly("undecided")}
          >
            ยังไม่ตัดสิน
          </button>
        </div>
      </div>

      <div className={s.list}>
        {visible.map((item) => (
          <article key={item.slug} className={s.row}>
            <a href={withBase(`/w/${item.slug}/`)} className={s.thumb} target="_blank" rel="noreferrer">
              {item.shot ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={withBase(item.shot)} alt="" loading="lazy" decoding="async" />
              ) : (
                <span className={s.noShot}>ไม่มีรูป</span>
              )}
            </a>

            <div className={s.body}>
              <div className={s.rowTop}>
                <a href={withBase(`/w/${item.slug}/`)} className={s.name} target="_blank" rel="noreferrer">
                  {item.name}
                </a>
                {item.recommended ? <span className={s.badge}>แนะนำ</span> : null}
              </div>
              <p className={s.what}>{item.what}</p>
              <p className={s.meta}>
                {item.category} · {item.year} · {item.evidence}
              </p>
            </div>

            <div className={s.choices} role="group" aria-label={`ระดับของ ${item.name}`}>
              {levels.map((level) => (
                <button
                  key={level.id}
                  type="button"
                  title={level.hint}
                  className={picks[item.slug] === level.id ? s.pickOn : s.pick}
                  onClick={() => setPicks((prev) => ({ ...prev, [item.slug]: level.id }))}
                  aria-pressed={picks[item.slug] === level.id}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>

      <section className={s.exportBox}>
        <h2 className={s.exportTitle}>โค้ดที่ต้องแก้</h2>
        <p className={s.exportNote}>
          กดคัดลอกแล้วส่งมาให้ผมได้เลย หรือเอาไปวางใน <code>src/content/projects.ts</code> เอง
        </p>
        <pre className={s.code}>{snippet}</pre>
        <button type="button" className={s.copyBtn} onClick={copy}>
          {copied ? "คัดลอกแล้ว ✓" : "คัดลอกผลเลือก"}
        </button>
      </section>
    </div>
  );
}
