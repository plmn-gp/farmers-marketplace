import type { Metadata } from "next";
import Link from "next/link";
import boundaries from "@/agri-data/data/nuts2-boundaries.json";
import regions from "@/agri-data/data/regions.json";
import vegetables from "@/agri-data/data/vegetables-2025.json";
import { Intro } from "@/agri-data/intro";
import { fillOf } from "@/agri-data/palette";
import { toShapes } from "@/agri-data/projection";
import { formatShare, toView } from "@/agri-data/statistics";
import type { Dataset } from "@/agri-data/statistics";

export const metadata: Metadata = {
  title: "Agri Data | Карти на българското земеделие",
  description: "Къде и какво се произвежда в България, на карти по официални данни.",
};

const UPCOMING = [
  ["Полски култури", "Пшеница, царевица, слънчоглед, ечемик, рапица"],
  ["Овощарство", "Ябълки, череши, сливи, праскови, орехи"],
  ["Лозарство", "Площи и производство на грозде"],
  ["Животновъдство", "Говеда, биволи, овце, кози, свине, птици"],
  ["Пчеларство", "Пчелни семейства, стопанства и мед"],
  ["Стопанства", "Брой, размер и специализация"],
];

export default function AgriDataHome() {
  const data = vegetables as Dataset;
  const map = toShapes(boundaries);
  const { rows } = toView(data.crops[0], data.indicators[0], regions);
  const [leader] = rows;

  return (
    <>
      <Intro map={map} />
      <main className="mx-auto max-w-6xl px-4 pb-14 pt-7 lg:pt-12">
        <div className="grid items-center gap-7 lg:grid-cols-[2fr_3fr] lg:gap-14">
          <div>
            <h1 className="text-balance text-4xl font-bold leading-[1.1] lg:text-5xl">Къде какво се отглежда в България</h1>
            <p className="mt-4 max-w-prose text-lg leading-relaxed">
              Официалната земеделска статистика на карта. Избери тема и култура и виж кои райони водят, с колко и откъде са числата.
            </p>
            <Link
              href="/agri-data/zelenchuci"
              className="mt-6 inline-flex min-h-12 items-center rounded bg-agri-forest px-5 text-lg font-medium text-white hover:bg-agri-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-agri-green"
            >
              Отвори картата на зеленчуците
            </Link>
          </div>
          <figure>
            <svg viewBox={`0 0 ${map.width} ${map.height}`} className="block w-full" role="img" aria-label="Карта на производството на домати по райони">
              {map.shapes.map((s) => (
                <path key={s.code} d={s.path} fill={fillOf(rows.find((r) => r.code === s.code)?.level ?? null)} stroke="#FFFFFF" strokeWidth={1.2} strokeLinejoin="round" />
              ))}
            </svg>
            <figcaption className="mt-3 text-agri-muted">
              Домати, {data.year} г.: {leader.name} район дава {formatShare(leader.share)} от производството. Данни: {data.source.name}.
            </figcaption>
          </figure>
        </div>

        <section className="mt-12 lg:mt-16">
          <h2 className="text-2xl font-bold">Теми</h2>
          <ul className="mt-3 border-t-2 border-agri-ink sm:grid sm:grid-cols-2 sm:gap-x-10">
            <li className="border-b border-agri-line sm:col-span-2">
              <Link href="/agri-data/zelenchuci" className="block bg-agri-yellow/35 px-3 py-4 hover:bg-agri-yellow/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-agri-forest">
                <span className="text-lg font-bold underline underline-offset-4">Зеленчуци</span>
                <span className="mt-0.5 block">{data.crops.length} култури: производство, площ и среден добив за {data.year} г.</span>
              </Link>
            </li>
            {UPCOMING.map(([name, detail]) => (
              <li key={name} className="flex items-baseline justify-between gap-4 border-b border-agri-line px-3 py-4 text-agri-muted">
                <span>
                  <span className="block text-lg font-medium">{name}</span>
                  <span className="block">{detail}</span>
                </span>
                <span className="shrink-0 text-sm">Предстои</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
