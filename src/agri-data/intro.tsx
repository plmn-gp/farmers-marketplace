"use client";

import Image from "next/image";
import { useState } from "react";
import mark from "./agri-bg-mark.svg";

/** Plays on a full page load. A tap skips it, and reduced motion hides it in CSS. */
export function Intro() {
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
      <div className="text-center">
        <Image src={mark} alt="" preload unoptimized className="mx-auto w-32 sm:w-44" />
        <p className="mt-4 text-5xl font-bold text-agri-forest sm:text-6xl">Agri Data</p>
      </div>
    </div>
  );
}
