"use client";

import Link from "next/link";
import { useState } from "react";
import { LIGHT } from "./palette";
import { legendLabels } from "./statistics";
import { RegionMap } from "./region-map";
import type { MapGeometry } from "./region-map";
import { formatShare, formatValue, NO_DATA, toView } from "./statistics";
import type { Dataset, Region } from "./statistics";

export function HomeMap({
  dataset,
  regions,
  map,
  headline = "Къде отглеждаме",
  ctaLabel = "Виж таблицата и източника",
  initialCropId,
}: {
  dataset: Dataset;
  regions: Region[];
  map: MapGeometry;
  headline?: string;
  ctaLabel?: string;
  initialCropId?: string;
}) {
  const [cropId, setCropId] = useState(initialCropId ?? dataset.crops[0].id);
  // null follows the leading region, so a new crop always opens on its own leader.
  const [picked, setPicked] = useState<string | null>(null);
  const crop = dataset.crops.find((c) => c.id === cropId) ?? dataset.crops[0];
  const indicator = dataset.indicators[0];
  const { rows, breaks } = toView(crop, indicator, regions);
  const row = rows.find((r) => r.code === picked) ?? rows[0];
  // Keeps the arrow beside the last word, and "и" with the word after it.
  const words = crop.crop.toLowerCase().replace(" и ", " и\u00a0").split(" ");
  const lastWord = words.pop();

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-x-10 gap-y-7 px-4 pb-10 pt-5 lg:grid-cols-[2fr_3fr] lg:pb-16 lg:pt-8">
      <div>
        <h1 className="text-[2.5rem] font-bold leading-[1.15] lg:text-[3.4rem] lg:leading-[1.12]">
          {headline}{" "}
          <span className="relative mt-1.5 inline-block max-w-full rounded bg-agri-yellow px-3 pb-1 leading-[1.1] text-agri-ink focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-white">
            <span aria-hidden>
              {words.join(" ")}{" "}
              <span className="whitespace-nowrap">
                {lastWord}
                <svg
                  viewBox="0 0 11 7"
                  className="ml-[.35em] inline-block w-[.5em] align-middle"
                >
                  <path
                    d="M1 1l4.5 4.5L10 1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  />
                </svg>
              </span>
            </span>
            <select
              aria-label="Избери култура"
              value={crop.id}
              onChange={(e) => {
                setCropId(e.target.value);
                setPicked(null);
              }}
              className="absolute inset-0 w-full cursor-pointer text-base opacity-0"
            >
              {dataset.crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.crop}
                </option>
              ))}
            </select>
          </span>
        </h1>
        <p
          aria-live="polite"
          className="mt-5 max-w-md text-lg leading-relaxed lg:text-xl lg:leading-relaxed"
        >
          {row.value === null ? (
            `${row.name} район: ${NO_DATA.toLowerCase()}.`
          ) : (
            <>
              {row.name} район дава{" "}
              <strong className="text-agri-yellow">
                {formatValue(row.value, indicator.unit)}
              </strong>
              , или{" "}
              <strong className="text-agri-yellow">
                {formatShare(row.share)}
              </strong>{" "}
              от производството в страната през {dataset.year} г.
            </>
          )}
        </p>
        <Link
          href={`/agri-data/zelenchuci?kultura=${crop.id}`}
          className="mt-6 inline-flex min-h-13 items-center rounded bg-white px-5 text-lg font-medium text-agri-forest hover:bg-agri-yellow hover:text-agri-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white"
        >
          {ctaLabel}
        </Link>
      </div>

      <figure>
        <RegionMap
          map={map}
          rows={rows}
          unit={indicator.unit}
          tone="dark"
          selected={row.code}
          onSelect={setPicked}
          label={`Карта: ${crop.crop.toLowerCase()}, производство по райони в тонове, ${dataset.year} г. Числата са в таблицата на страницата „Зеленчуци“.`}
        />
        <ul
          aria-label="Легенда в тонове"
          className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm"
        >
          {legendLabels(breaks).map((label, index) => (
            <li key={label} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-4 border border-white"
                style={{ background: LIGHT.fills[index] }}
              />
              {label}
            </li>
          ))}
          {rows.some((item) => item.value === null) && <li>{NO_DATA}</li>}
        </ul>
        <figcaption className="mt-3 text-base text-[#D3EACD]">
          Тонове по райони. По-тъмно зелено означава повече тонове. Избери
          район, за да видиш дела му. Данни: {dataset.source.name}.
        </figcaption>
      </figure>
    </div>
  );
}
