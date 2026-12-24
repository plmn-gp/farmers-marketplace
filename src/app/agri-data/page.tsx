import type { Metadata } from "next";
import Link from "next/link";
import { themes } from "@/agri-data/themes";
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


export default function AgriDataHome() {
  const data = vegetables as Dataset;
  const map = toShapes(boundaries);

  return (
    <>
      <Intro />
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
            <div className="divide-y divide-agri-line">
              {themes.map((theme) => <Link
                key={theme.slug}
                href={"/agri-data/" + theme.slug + "?nivo=NUTS%202"}
                className="flex min-h-24 items-center justify-between gap-4 py-5 text-agri-forest hover:bg-agri-surface focus-visible:outline-3 focus-visible:outline-agri-forest"
              >
                <span>
                  <span className="block text-2xl font-bold">{theme.title}</span>
                  <span className="mt-1 block text-base text-agri-muted">{theme.description}</span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-2xl">→</span>
              </Link>)}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
