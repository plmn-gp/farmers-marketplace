"use client";

import Image from "next/image";
import { useState } from "react";
import logo from "./agri-bg-logo.svg";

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
      <Image src={logo} alt="" preload unoptimized className="w-64 sm:w-96" />
    </div>
  );
}
