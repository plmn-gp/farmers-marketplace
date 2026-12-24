"use client";

import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { fillOf, LIGHT } from "./palette";
import { RegionMap } from "./region-map";
import type { MapGeometry } from "./region-map";
import { formatNumber, formatShare, formatValue, legendLabels, NO_DATA, toView } from "./statistics";
import type { Dataset, Region } from "./statistics";

const STATUS = {
  final: "Данните са окончателни.",
  preliminary: "Данните са предварителни.",
  unstated: "Източникът не посочва дали данните са окончателни.",
};

type Props = { dataset: Dataset; regions: Region[]; map: MapGeometry };
type Choice = { cropId?: string | null; indicatorId?: string | null };

/** Keeps the crop and indicator in the address, so an article can link to an exact map. */
export function LinkedStatisticsMap(props: Props) {
  const params = useSearchParams();
  const choice = { cropId: params.get("kultura"), indicatorId: params.get("pokazatel") };
  return (
    <StatisticsMap
      {...props}
      {...choice}
      onChoose={(change) => {
        const next = new URLSearchParams(window.location.search);
        if (change.cropId) next.set("kultura", change.cropId);
        if (change.indicatorId) next.set("pokazatel", change.indicatorId);
        window.history.replaceState(null, "", `?${next}`);
      }}
    />
  );
}

export function StatisticsMap({ dataset, regions, map, cropId, indicatorId, onChoose }: Props & Choice & { onChoose?: (change: Choice) => void }) {
  const crop = dataset.crops.find((c) => c.id === cropId) ?? dataset.crops[0];
  const indicator = dataset.indicators.find((i) => i.id === indicatorId) ?? dataset.indicators[0];
  const { rows, breaks, country } = toView(crop, indicator, regions);
  // null follows the leading region until the reader picks one.
  const [picked, setPicked] = useState<string | null>(null);
  const row = rows.find((r) => r.code === picked) ?? rows[0];
  const region = regions.find((r) => r.code === row.code);
  const { source } = dataset;
  const { unit } = indicator;
  const isTotal = indicator.kind === "total";

  return (
    <main>
      <div className="bg-agri-forest text-white">
        <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-5 px-4 pb-6 pt-4 lg:grid-cols-[3fr_2fr] lg:items-end lg:pb-8">
          <h1 className="text-balance text-3xl font-bold leading-tight lg:text-[2.6rem]">
            {crop.crop}: {indicator.name.toLowerCase()} по райони, {dataset.year} г.
          </h1>
          <div className="grid grid-cols-[1.15fr_1.5fr_.9fr] gap-2 sm:gap-3">
            <Select label="Култура" value={crop.id} onChange={(id) => onChoose?.({ cropId: id })} options={dataset.crops.map((c) => [c.id, c.crop])} />
            <Select label="Показател" value={indicator.id} onChange={(id) => onChoose?.({ indicatorId: id })} options={dataset.indicators.map((i) => [i.id, i.name])} />
            <Select label="Година" value={String(dataset.year)} options={[[String(dataset.year), String(dataset.year)]]} />
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-7 px-4 pb-14 pt-5 lg:grid-cols-[3fr_2fr] lg:pt-8">
        <section aria-label="Карта">
          <RegionMap
            map={map}
            rows={rows}
            unit={unit}
            tone="light"
            selected={row.code}
            onSelect={setPicked}
            label={`Карта на шестте статистически района: ${crop.crop}, ${indicator.name.toLowerCase()}, ${dataset.year} г. Числата са в таблицата.`}
          />

          <div aria-live="polite" className="mt-3 rounded border-2 border-agri-yellow bg-agri-yellow/20 px-4 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="text-lg font-medium">{row.name} район</h2>
              <p className={row.value === null ? "text-lg" : "text-3xl font-bold"}>{formatValue(row.value, unit)}</p>
            </div>
            {isTotal && row.share !== null && (
              <p className="text-lg">{formatShare(row.share)} от {indicator.id === "area" ? "площта" : "производството"} в България</p>
            )}
            {!isTotal && country !== null && <p className="text-lg">Средно за България: {formatValue(country, unit)}</p>}
            <p className="mt-1">{isTotal ? "Общо" : "Средно"} за областите {region?.provinceNames.join(", ")}.</p>
          </div>

          <h2 className="mt-5 font-medium">{indicator.unitName}</h2>
          <ul aria-label="Легенда" className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:flex sm:flex-wrap">
            {legendLabels(breaks).map((label, i) => (
              <Swatch key={label} fill={LIGHT.fills[i]} label={label} />
            ))}
            {rows.some((r) => r.value === null) && <Swatch fill={LIGHT.noData} label={NO_DATA} />}
          </ul>
        </section>

        <section aria-label="Таблица">
          <table className="w-full border-collapse text-lg">
            <caption className="sr-only">{crop.crop}, {indicator.name.toLowerCase()} по райони</caption>
            <thead>
              <tr className="border-b-2 border-agri-forest text-base">
                <th scope="col" className="pb-2 pl-2 text-left font-medium">Район</th>
                <th scope="col" className="pb-2 text-right font-medium last:pr-2">{indicator.unitName}</th>
                {isTotal && <th scope="col" className="pb-2 pl-3 pr-2 text-right font-medium">Дял</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const active = r.code === row.code;
                return (
                  <tr key={r.code} onClick={() => setPicked(r.code)} className={`cursor-pointer border-b border-agri-line ${active ? "bg-agri-yellow/35" : "hover:bg-agri-surface"}`}>
                    <th scope="row" className="p-0 text-left font-normal">
                      <button
                        type="button"
                        aria-pressed={active}
                        className={`flex min-h-13 w-full cursor-pointer items-center gap-2.5 pl-2 text-left focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-agri-forest ${active ? "font-bold" : ""}`}
                      >
                        <span aria-hidden className="size-4 shrink-0 border border-agri-muted/50" style={{ background: fillOf(LIGHT, r.level) }} />
                        {r.name}
                      </button>
                    </th>
                    {r.value === null ? (
                      <td colSpan={isTotal ? 2 : 1} className="pr-2 text-right text-base text-agri-muted">{NO_DATA}</td>
                    ) : (
                      <>
                        <td className="text-right tabular-nums last:pr-2">{formatNumber(r.value)}</td>
                        {isTotal && <td className="pl-3 pr-2 text-right tabular-nums">{formatShare(r.share)}</td>}
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
            {country !== null && (
              <tfoot>
                <tr className="font-bold">
                  <th scope="row" className="py-3 pl-2 text-left">{isTotal ? "България" : "Средно за България"}</th>
                  <td className="text-right tabular-nums last:pr-2">{formatNumber(country)}</td>
                  {isTotal && <td className="pl-3 pr-2 text-right tabular-nums">100%</td>}
                </tr>
              </tfoot>
            )}
          </table>

          <h2 className="mt-6 text-lg font-medium">Източник</h2>
          <div className="mt-1 space-y-2 leading-relaxed">
            <p>
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-agri-forest underline underline-offset-4">
                {source.name}
              </a>
              , публикуван на {source.publishedAt.split("-").reverse().join(".")} г.
            </p>
            <p>
              {indicator.id === "production" ? crop.productionScope : "Само открити площи, без оранжериите."}{" "}
              {indicator.unit !== indicator.sourceUnit && `Преизчислено от ${indicator.sourceUnit}. `}
              {STATUS[dataset.status]}
            </p>
            <p>Районите са шестте статистически района (NUTS 2), в сила до 31.12.2026 г. Границите са опростени, по geoBoundaries.</p>
          </div>
        </section>
      </div>
    </main>
  );
}

function Swatch({ fill, label }: { fill: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className="size-4.5 shrink-0 border border-agri-muted/50" style={{ background: fill }} />
      {label}
    </li>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange?: (value: string) => void }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="h-12 w-full truncate rounded border border-white bg-white pl-1.5 text-base text-agri-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-agri-yellow sm:pl-2"
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </div>
  );
}
