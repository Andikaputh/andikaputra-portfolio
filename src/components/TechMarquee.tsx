"use client";

import React, { useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Pause, Play } from "lucide-react";

const TECHS = [
  "Python",
  "PyTorch",
  "TensorFlow",
  "FastAPI",
  "Docker",
  "Kafka",
  "PostgreSQL",
  "MLflow",
  "ChromaDB",
  "Tableau",
  "Next.js",
  "SQL",
];

export const TechMarquee: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [paused, setPaused] = useState(false);
  const PlaybackIcon = paused ? Play : Pause;

  return (
    <div ref={ref} className="flex min-h-12 w-full items-center border-y border-white/10">
      <div className="relative min-w-0 flex-1 overflow-hidden py-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#08090b] to-transparent motion-reduce:hidden"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#08090b] to-transparent motion-reduce:hidden"
        />

        <div data-tech-track className="flex w-max motion-safe:animate-[marquee_48s_linear_infinite] hover:[animation-play-state:paused]! motion-reduce:w-full" style={{ animationPlayState: inView && !paused ? "running" : "paused" }}>
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy === 1}
              aria-label={copy === 0 ? "Technologies used" : undefined}
              className={`flex shrink-0 items-center ${copy === 1 ? "motion-reduce:hidden" : "motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-2"}`}
            >
              {TECHS.map((tech) => (
                <li
                  key={tech}
                  className="flex items-center whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.2em] text-[#a5a09a]"
                >
                  <span aria-hidden className="mx-5 h-1 w-1 rounded-full bg-accent/60" />
                  {tech}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button
        className="mr-2 grid size-11 shrink-0 place-items-center rounded-sm text-[#c9c4bc] transition-colors hover:bg-white/5 hover:text-[#f4f1ea] focus-visible:-outline-offset-4 motion-reduce:hidden"
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play running text" : "Pause running text"}
        title={paused ? "Play running text" : "Pause running text"}
      >
        <PlaybackIcon size={14} aria-hidden className="motion-safe:animate-[feedback-in_150ms_ease-out]" />
      </button>
    </div>
  );
};
