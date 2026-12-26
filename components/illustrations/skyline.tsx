"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { animateRiver } from "./river-motion";

// Positions are in the geographical drawing, independent of the reading direction.
const birds = [
  [2, 23, 0.79],
  [5.4, 14, 0.92],
  [9.5, 9.2, 0.67],
  [14.4, 16, 0.73],
  [17.2, 13, 0.86],
  [23.4, 6, 0.7],
  [27.6, 24, 0.93],
  [29.4, 31, 0.76],
  [34.8, 20, 0.64],
  [37.9, 37, 0.86],
  [42.3, 45, 0.7],
  [47.4, 40, 0.8],
  [54.1, 47, 0.76],
  [58.7, 36, 0.88],
  [60.4, 30, 0.64],
  [64.5, 19, 0.76],
  [71.3, 7.4, 0.6],
  [75.1, 15.6, 0.83],
  [80, 8.3, 0.68],
  [86.5, 18.4, 0.92],
  [89.2, 29.4, 0.68],
  [94.8, 22.1, 0.84],
  [97.4, 13.1, 0.64],
] as const;

export function Skyline() {
  const scene = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof animateRiver> | null>(null);
  const [paused, setPaused] = useState(false);
  const t = useTranslations("home");
  const locale = useLocale();
  useEffect(() => {
    if (!scene.current) return;
    const animation = animateRiver(scene.current, locale === "ar" ? -1 : 1);
    motion.current = animation;
    return () => {
      motion.current = null;
      animation.dispose();
    };
  }, [locale]);
  useEffect(() => {
    motion.current?.setPaused(paused);
  }, [paused, locale]);
  const label = t(paused ? "resumeScene" : "pauseScene");
  return (
    <>
      <button
        className="scene-control"
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setPaused((state) => !state)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          {paused ? <path d="M4 2 14 8 4 14Z" /> : <path d="M4 2.5h2.8v11H4zm5.2 0H12v11H9.2z" />}
        </svg>
      </button>
      <div ref={scene} className="river" dir="ltr" data-testid="nile">
        <span aria-hidden="true" className="setting-sun" />
        <picture>
          <source
            media="(max-width: 720px)"
            srcSet="/art/khartoum-compact.svg"
            width={900}
            height={350}
          />
          <Image
            unoptimized
            loading="eager"
            fetchPriority="low"
            src="/art/khartoum.svg"
            className="city"
            width={1800}
            height={350}
            alt={t("skyline")}
          />
        </picture>
        <div className="flock" aria-hidden="true">
          {birds.map(([x, y, size], index) => (
            <svg
              className="river-bird"
              key={index}
              data-position={x}
              data-altitude={y}
              viewBox="-12 -10 24 18"
              style={{ insetInlineStart: x + "%", insetBlockStart: y + "%", width: size + "em" }}
            >
              <path d="M-11 -4Q-5 -5 0 1Q4 -5 11 -4" />
            </svg>
          ))}
        </div>
      </div>
    </>
  );
}
