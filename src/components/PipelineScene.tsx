"use client";

import React, { useRef, useState } from "react";
import { motion, useInView, useMotionValue, useSpring } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const SLICES = [-1, 0, 1];
const SIDES = [0, 1, 2, 3];
const CAP_TILES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const LEGEND = [
  { label: "Serving", detail: "FastAPI · Docker" },
  { label: "Model", detail: "XGBoost · TensorFlow" },
  { label: "Data", detail: "Batch · Stream" },
];

const HOME = { pitch: -24, yaw: 0 };
const spring = { stiffness: 190, damping: 28 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const PipelineScene: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const angle = useRef(HOME);
  const visible = useInView(ref, { amount: 0.25 });
  const reducedMotion = useReducedMotion();
  const [dragging, setDragging] = useState(false);
  const [paused, setPaused] = useState(false);
  const pitch = useMotionValue(HOME.pitch);
  const yaw = useMotionValue(HOME.yaw);
  const rotateX = useSpring(pitch, spring);
  const rotateY = useSpring(yaw, spring);

  const setView = (next = angle.current, jump = reducedMotion) => {
    if (jump) {
      pitch.jump(next.pitch);
      yaw.jump(next.yaw);
      rotateX.jump(next.pitch);
      rotateY.jump(next.yaw);
    } else {
      pitch.set(next.pitch);
      yaw.set(next.yaw);
    }
  };
  const turn = (delta: number) => {
    angle.current = { ...angle.current, yaw: angle.current.yaw + delta };
    setView();
  };

  const controls = "grid size-11 place-items-center rounded-md border border-white/10 text-[#c9c4bc] transition-colors hover:border-white/30 hover:text-[#f4f1ea]";

  return (
    <div ref={ref} className="select-none" data-scene>
      <div className="cube-scene relative flex h-[300px] items-center justify-center [perspective:1300px] sm:h-[400px]" aria-hidden>
        <motion.div
          className="relative grid size-[min(100%,18rem)] touch-[pan-y_pinch-zoom] place-items-center [transform-style:preserve-3d] sm:size-[20rem]"
          style={{ cursor: dragging ? "grabbing" : "grab" }}
          data-scene-drag
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse" || event.buttons || reducedMotion) return;
            const rect = event.currentTarget.getBoundingClientRect();
            setView({ ...angle.current, pitch: angle.current.pitch + ((event.clientY - rect.top) / rect.height - 0.5) * 12, yaw: angle.current.yaw + ((event.clientX - rect.left) / rect.width - 0.5) * 16 });
          }}
          onPointerLeave={() => { if (!dragging) setView(); }}
          onPanStart={() => setDragging(true)}
          onPan={(event, { delta, offset }) => {
            if (event.pointerType === "touch" && Math.abs(offset.y) > Math.abs(offset.x)) return;
            const pitchDelta = event.pointerType === "touch" ? 0 : delta.y;
            angle.current = { ...angle.current, pitch: clamp(angle.current.pitch - pitchDelta * 0.35, -75, 70), yaw: angle.current.yaw + delta.x * 0.45 };
            setView();
          }}
          onPanEnd={() => setDragging(false)}
        >
          <motion.div data-scene-object className="scene-cube pointer-events-none relative [transform-style:preserve-3d]" style={{ rotateX, rotateY }}>
            <div
              data-cube-orbit
              className="cube-orbit absolute inset-0 [transform-style:preserve-3d]"
              style={{ animationPlayState: visible && !paused && !dragging ? "running" : "paused" }}
            >
              {SLICES.map((slice) => (
                <div key={slice} className="cube-slice absolute inset-x-0 top-1/2 [transform-style:preserve-3d]" style={{ transform: `translateY(calc(${slice} * var(--cube-step) - var(--cube-slab) / 2))` }}>
                  <div data-cube-slice className="cube-layer absolute inset-0 [transform-style:preserve-3d]" data-turn={slice === 0 ? undefined : slice}>
                    {SIDES.map((side) => (
                      <div key={side} className="cube-face cube-side" style={{ transform: `rotateY(${side * 90}deg) translateZ(var(--cube-radius))` }}>
                        {SLICES.map((tile) => (
                          <span key={tile} className="cube-tile" data-lit={tile === (side + slice + 4) % 3 - 1 && (side + slice) % 2 === 0 ? "" : undefined} />
                        ))}
                      </div>
                    ))}
                    {[-1, 1].map((face) => {
                      const outside = face === -slice;
                      return (
                        <div key={face} className="cube-face cube-cap" data-cap={outside ? (face === 1 ? "top" : "bottom") : undefined} style={{ transform: `translateY(-50%) rotateX(${face * 90}deg) translateZ(calc(var(--cube-slab) / 2))` }}>
                          {outside && CAP_TILES.map((tile) => <span key={tile} className="cube-tile" data-lit={tile === 4 ? "" : undefined} />)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#a5a09a]">Drag to rotate</p>
        <div role="group" aria-label="3D scene controls" className="flex gap-1">
          <button type="button" className={controls} aria-label="Rotate left" onClick={() => turn(-18)}><ChevronLeft size={16} aria-hidden /></button>
          <button type="button" className={controls} aria-label="Rotate right" onClick={() => turn(18)}><ChevronRight size={16} aria-hidden /></button>
          <button type="button" className={controls} aria-label="Reset view" onClick={() => { angle.current = HOME; setView(); }}><RotateCcw size={15} aria-hidden /></button>
          <button type="button" className={`${controls} motion-reduce:hidden`} aria-label={paused ? "Play cube motion" : "Pause cube motion"} title={paused ? "Play cube motion" : "Pause cube motion"} onClick={() => setPaused((value) => !value)}>{paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}</button>
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 font-mono text-[10px] uppercase tracking-[0.14em]">
        {LEGEND.map((item, index) => (
          <li key={item.label} className="space-y-1">
            <span className="flex items-center gap-1.5 text-[#f4f1ea]">
              <span
                className="h-1 w-1 rounded-full bg-accent"
                style={{ opacity: 1 - index * 0.28 }}
              />
              {item.label}
            </span>
            <span className="block text-[9.5px] normal-case tracking-normal text-[#8c8781]">
              {item.detail}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
