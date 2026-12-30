import Link from "next/link";
import boundaries from "./data/nuts2-boundaries.json";
import regions from "./data/regions.json";
import vegetables from "./data/vegetables-2025.json";
import { HomeMap } from "./home-map";
import { Intro } from "./intro";
import { toShapes } from "./projection";
import type { Dataset } from "./statistics";
import type { SiteContent } from "./site-content";
export function AtlasHomepage({ content }: { content: SiteContent }) {
  return (
    <>
      <Intro />
      <main>
        <div className="bg-agri-forest text-white">
          <HomeMap
            dataset={vegetables as Dataset}
            regions={regions}
            map={toShapes(boundaries)}
            headline={content.headline}
            ctaLabel={content.ctaLabel}
            initialCropId={content.featuredCrop}
          />
        </div>
        <section
          id="temi"
          className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-4 py-10 lg:grid-cols-[2fr_3fr] lg:py-14"
        >
          <div>
            <h2 className="text-2xl font-bold">{content.themesHeading}</h2>
            <p className="mt-2 max-w-md text-lg leading-relaxed">
              {content.themesIntro}
            </p>
          </div>
          <div>
            <div className="divide-y divide-agri-line">
              {content.themes
                .filter((t) => t.visible)
                .map((theme) => (
                  <Link
                    key={theme.slug}
                    href={`/agri-data/${theme.slug}?nivo=NUTS%202`}
                    className="flex min-h-24 items-center justify-between gap-4 py-5 text-agri-forest hover:bg-agri-surface focus-visible:outline-3 focus-visible:outline-agri-forest"
                  >
                    <span>
                      <span className="block text-2xl font-bold">
                        {theme.title}
                      </span>
                      <span className="mt-1 block text-base text-agri-muted">
                        {theme.description}
                      </span>
                    </span>
                    <span aria-hidden="true" className="shrink-0 text-2xl">
                      →
                    </span>
                  </Link>
                ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
