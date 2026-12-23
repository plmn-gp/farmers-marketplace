"use client";

import { useState } from "react";
import { DARK, FOREST, YELLOW } from "./palette";
import type { Shape } from "./projection";

// West to east, so the country fills in like a line of text.
const ORDER = ["BG31", "BG41", "BG32", "BG42", "BG33", "BG34"];
const [, MID, LIGHT_GREEN] = DARK.fills;
const SHADE: Record<string, string> = { BG31: MID, BG41: LIGHT_GREEN, BG32: LIGHT_GREEN, BG42: YELLOW, BG33: MID, BG34: LIGHT_GREEN };

/** Plays on a full page load. A tap skips it, and reduced motion hides it in CSS. */
export function Intro({ map }: { map: { shapes: Shape[]; width: number; height: number } }) {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div
      aria-hidden
      className="agri-intro fixed inset-0 z-50 grid place-items-center bg-agri-forest"
      onClick={() => setDone(true)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setDone(true);
      }}
    >
      <div className="w-56 text-center sm:w-72">
        <svg viewBox={`0 0 ${map.width} ${map.height}`} className="block w-full">
          {map.shapes.map((s) => (
            <path key={s.code} d={s.path} fill={SHADE[s.code]} stroke={FOREST} strokeWidth={3} style={{ animationDelay: `${ORDER.indexOf(s.code) * 110}ms` }} />
          ))}
        </svg>
        <p className="mt-4 text-5xl font-bold text-white sm:text-6xl">Agri Data</p>
      </div>
    </div>
  );
}
