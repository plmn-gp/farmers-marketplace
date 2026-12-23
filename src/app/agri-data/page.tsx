import type { Metadata } from "next";
import Link from "next/link";
import boundaries from "@/agri-data/data/nuts2-boundaries.json";
import regions from "@/agri-data/data/regions.json";
import vegetables from "@/agri-data/data/vegetables-2025.json";
import { HomeMap } from "@/agri-data/home-map";
import { Intro } from "@/agri-data/intro";
import { toShapes } from "@/agri-data/projection";
import type { Dataset } from "@/agri-data/statistics";

export const metadata: Metadata = {
  title: "Agri Data | Карти на българското земеделие",
  description: "Къде и какво се произвежда в България, на карти по официални данни.",
};

const UPCOMING = ["Полски култури", "Овощарство", "Лозарство", "Животновъдство", "Пчеларство", "Структура на стопанствата"];

export default function AgriDataHome() {
  const data = vegetables as Dataset;
  const map = toShapes(boundaries);

  return (
    <>
      <Intro map={map} />
      <main>
        <div className="bg-agri-forest text-white">
          <HomeMap dataset={data} regions={regions} map={map} />
        </div>
        <section id="temi" className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-4 py-10 lg:grid-cols-[2fr_3fr] lg:py-14">
          <div>
            <h2 className="text-2xl font-bold">Теми</h2>
            <p className="mt-2 max-w-md text-lg leading-relaxed">
              Всяка тема има своя карта и таблица с официални данни, а до числата винаги стои източникът.
            </p>
          </div>
          <div>
            <Link
              href="/agri-data/zelenchuci"
              className="flex min-h-24 items-center justify-between gap-4 rounded bg-agri-yellow px-5 py-4 hover:bg-agri-forest hover:text-white focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-agri-forest"
            >
              <span>
                <span className="block text-2xl font-bold">Зеленчуци</span>
                <span className="mt-0.5 block text-lg">Производство, площ и среден добив за {data.year} г.</span>
              </span>
              <svg aria-hidden viewBox="0 0 7 11" className="w-3 shrink-0">
                <path d="M1 1l4.5 4.5L1 10" fill="none" stroke="currentColor" strokeWidth={1.8} />
              </svg>
            </Link>
            <h3 className="mt-7 text-lg font-medium">Предстоят</h3>
            <ul className="mt-2 grid gap-x-8 gap-y-1 text-lg text-agri-muted sm:grid-cols-2">
              {UPCOMING.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </>
  );
}
