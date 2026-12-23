"use client";

import { useState } from "react";
import { FILLS } from "./palette";
import type { Shape } from "./projection";

// West to east, so the country fills in like a line of text.
const ORDER = ["BG31", "BG41", "BG32", "BG42", "BG33", "BG34"];
const SHADE: Record<string, string> = { BG31: FILLS[1], BG41: FILLS[2], BG32: FILLS[2], BG42: FILLS[3], BG33: FILLS[1], BG34: FILLS[2] };

/** Plays on a full page load. A tap skips it, and reduced motion hides it in CSS. */
export function Intro({ map }: { map: { shapes: Shape[]; width: number; height: number } }) {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div
      aria-hidden
      className="agri-intro fixed inset-0 z-50 grid place-items-center bg-white"
      onClick={() => setDone(true)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setDone(true);
      }}
    >
      <div className="w-56 text-center sm:w-72">
        <svg viewBox={`0 0 ${map.width} ${map.height}`} className="block w-full">
          {map.shapes.map((s) => (
            <path key={s.code} d={s.path} fill={SHADE[s.code]} stroke="#FFFFFF" strokeWidth={3} style={{ animationDelay: `${ORDER.indexOf(s.code) * 110}ms` }} />
          ))}
        </svg>
        <p className="mt-4 text-5xl font-bold text-agri-forest sm:text-6xl">Agri Data</p>
      </div>
    </div>
  );
}
