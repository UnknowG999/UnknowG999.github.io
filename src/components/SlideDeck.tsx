"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import s from "./SlideDeck.module.css";

type Props = { children: React.ReactNode; labels: string[] };

export function SlideDeck({ children, labels }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const lockRef = useRef(0);
  const [active, setActive] = useState(0);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      const next = Math.max(0, Math.min(labels.length - 1, index));
      const slide = track.children[next] as HTMLElement | undefined;
      slide?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      setActive(next);
    },
    [labels.length],
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    // Below 900px the deck stacks vertically (see SlideDeck.module.css), so the
    // horizontal-deck shortcuts must not hijack scrolling or arrow keys.
    const isStacked = () => window.matchMedia("(max-width: 900px)").matches;

    const onKey = (e: KeyboardEvent) => {
      if (isStacked()) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        goTo(active + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goTo(active - 1);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isStacked()) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;

      const slide = (e.target as HTMLElement).closest("[data-slide]") as HTMLElement | null;
      if (slide && slide.scrollHeight - slide.clientHeight > 48) {
        const atTop = slide.scrollTop <= 1;
        const atEnd = slide.scrollTop + slide.clientHeight >= slide.scrollHeight - 1;
        if (!(e.deltaY < 0 ? atTop : atEnd)) return;
      }

      e.preventDefault();

      const now = Date.now();
      if (now - lockRef.current < 550) return;
      if (Math.abs(e.deltaY) < 8) return;

      lockRef.current = now;
      goTo(active + (e.deltaY > 0 ? 1 : -1));
    };

    const onFocusIn = (e: FocusEvent) => {
      if (isStacked()) return;
      const slide = (e.target as HTMLElement).closest("[data-slide]") as HTMLElement | null;
      if (!slide) return;
      const index = Array.from(track.children).indexOf(slide);
      if (index >= 0 && index !== active) goTo(index);
    };

    const onScroll = () => {
      const centre = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestGap = Infinity;
      Array.from(track.children).forEach((child, i) => {
        const el = child as HTMLElement;
        const gap = Math.abs(el.offsetLeft + el.clientWidth / 2 - centre);
        if (gap < bestGap) {
          bestGap = gap;
          best = i;
        }
      });
      setActive(best);
    };

    const onHash = () => {
      const id = window.location.hash.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      if (isStacked()) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const slide = target.closest("[data-slide]") as HTMLElement | null;
      if (!slide) return;
      const index = Array.from(track.children).indexOf(slide);
      if (index >= 0) goTo(index);
    };

    window.addEventListener("hashchange", onHash);
    window.setTimeout(onHash, 60);

    window.addEventListener("keydown", onKey);
    track.addEventListener("wheel", onWheel, { passive: false });
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("focusin", onFocusIn as EventListener);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", onHash);
      track.removeEventListener("wheel", onWheel);
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("focusin", onFocusIn as EventListener);
    };
  }, [active, goTo]);

  return (
    <>
      <div className={s.controls}>
        <button
          type="button"
          className={s.arrow}
          onClick={() => goTo(active - 1)}
          disabled={active === 0}
          aria-label="Previous card"
        >
          ←
        </button>

        <div className={s.dots}>
          {labels.map((label, i) => (
            <button
              key={label}
              type="button"
              className={i === active ? s.dotOn : s.dot}
              onClick={() => goTo(i)}
              aria-label={label}
              aria-current={i === active}
            />
          ))}
        </div>

        <button
          type="button"
          className={s.arrow}
          onClick={() => goTo(active + 1)}
          disabled={active === labels.length - 1}
          aria-label="Next card"
        >
          →
        </button>
      </div>

      <div className={s.track} ref={trackRef}>
        {children}
      </div>
    </>
  );
}
