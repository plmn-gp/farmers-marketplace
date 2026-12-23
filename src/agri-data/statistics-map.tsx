"use client";

import { useId, useState } from "react";
import type { Shape } from "./projection";
import { formatNumber, formatShare, formatValue, legendLabels, NO_DATA, toView } from "./statistics";
import { FILLS, fillOf, NO_DATA_FILL } from "./palette";
import type { Dataset, Region } from "./statistics";

const STATUS = {
  final: "Данните са окончателни.",
  preliminary: "Данните са предварителни.",
  unstated: "Източникът не посочва дали данните са окончателни.",
};

type Props = {
  dataset: Dataset;
  regions: Region[];
  map: { shapes: Shape[]; width: number; height: number };
};

export function StatisticsMap({ dataset, regions, map }: Props) {
  const [cropId, setCropId] = useState(dataset.crops[0].id);
  const [indicatorId, setIndicatorId] = useState<string>(dataset.indicators[0].id);
  const crop = dataset.crops.find((c) => c.id === cropId) ?? dataset.crops[0];
  const indicator = dataset.indicators.find((i) => i.id === indicatorId) ?? dataset.indicators[0];
  const { rows, breaks, country } = toView(crop, indicator, regions);
  const [selected, setSelected] = useState(rows[0].code);
  const { source } = dataset;
  const { unit } = indicator;
  const isTotal = indicator.kind === "total";

  const row = rows.find((r) => r.code === selected) ?? rows[0];
  const region = regions.find((r) => r.code === row.code);
  const outline = map.shapes.find((s) => s.code === row.code)?.path;
  const labels = legendLabels(breaks);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-5">
      <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
        {crop.crop}: {indicator.name.toLowerCase()} по райони, {dataset.year} г.
      </h1>

      <div className="mt-4 grid grid-cols-[1.15fr_1.5fr_.9fr] gap-2 sm:max-w-xl sm:gap-3">
        <Select label="Култура" value={crop.id} onChange={setCropId} options={dataset.crops.map((c) => [c.id, c.crop])} />
        <Select label="Показател" value={indicator.id} onChange={setIndicatorId} options={dataset.indicators.map((i) => [i.id, i.name])} />
        <Select label="Година" value={String(dataset.year)} options={[[String(dataset.year), String(dataset.year)]]} />
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
        <section aria-label="Карта">
          <svg
            viewBox={`0 0 ${map.width} ${map.height}`}
            className="block w-full select-none"
            role="img"
            aria-label={`Карта на шестте статистически района: ${crop.crop}, ${indicator.name.toLowerCase()}, ${dataset.year} г. Числата са в таблицата.`}
          >
            {map.shapes.map((shape) => {
              const r = rows.find((x) => x.code === shape.code);
              if (!r) return null;
              return (
                <path
                  key={shape.code}
                  d={shape.path}
                  fill={fillOf(r.level)}
                  stroke="#FFFFFF"
                  strokeWidth={1.2}
                  strokeLinejoin="round"
                  className="cursor-pointer hover:brightness-95"
                  onClick={() => setSelected(shape.code)}
                >
                  <title>{`${r.name}: ${formatValue(r.value, unit)}`}</title>
                </path>
              );
            })}
            <g pointerEvents="none">
              <path d={outline} fill="none" stroke="#25261F" strokeWidth={4.5} strokeLinejoin="round" />
              <path d={outline} fill="none" stroke="#FFD333" strokeWidth={2.5} strokeLinejoin="round" />
              {map.shapes.map((shape) => {
                const r = rows.find((x) => x.code === shape.code);
                const dark = r?.level === 2 || r?.level === 3;
                return (
                  <text
                    key={shape.code}
                    x={shape.label[0]}
                    y={shape.label[1]}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={13}
                    fontWeight={700}
                    fill={dark ? "#FFFFFF" : "#25261F"}
                    stroke={dark ? "#0C5C00" : "none"}
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {r && r.value !== null ? formatNumber(r.value) : "–"}
                  </text>
                );
              })}
            </g>
          </svg>

          <p className="mt-3 text-sm font-medium">{indicator.unitName}</p>
          <ul aria-label="Легенда" className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:flex sm:flex-wrap">
            {labels.map((label, i) => (
              <Swatch key={label} fill={FILLS[i]} label={label} />
            ))}
            {rows.some((r) => r.value === null) && <Swatch fill={NO_DATA_FILL} label={NO_DATA} />}
          </ul>

          <div aria-live="polite" className="mt-4 border-l-8 border-agri-yellow bg-agri-surface px-4 py-3">
            <h2 className="font-medium">{row.name} район</h2>
            <p className="mt-0.5 text-2xl font-bold">{formatValue(row.value, unit)}</p>
            {isTotal && row.share !== null && (
              <p>{formatShare(row.share)} от {indicator.id === "area" ? "площта" : "производството"} в България</p>
            )}
            {!isTotal && country !== null && <p>Средно за България: {formatValue(country, unit)}</p>}
            <p className="mt-1.5 text-sm text-agri-muted">{isTotal ? "Общо" : "Средно"} за областите {region?.provinceNames.join(", ")}.</p>
          </div>
        </section>

        <section aria-label="Таблица">
          <table className="w-full border-collapse">
            <caption className="pb-2 text-left text-sm text-agri-muted">Натисни район, за да го видиш на картата.</caption>
            <thead>
              <tr className="border-b-2 border-agri-ink text-sm">
                <th scope="col" className="py-2 pl-2 text-left font-medium">Район</th>
                <th scope="col" className="py-2 text-right font-medium last:pr-2">{indicator.unitName}</th>
                {isTotal && <th scope="col" className="py-2 pr-2 text-right font-medium">Дял</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const active = r.code === row.code;
                return (
                  <tr key={r.code} onClick={() => setSelected(r.code)} className={`cursor-pointer border-b border-agri-line ${active ? "bg-agri-yellow/35" : "hover:bg-agri-surface"}`}>
                    <th scope="row" className="p-0 text-left font-normal">
                      <button
                        type="button"
                        aria-pressed={active}
                        className={`flex min-h-12 w-full cursor-pointer items-center gap-2.5 pl-2 text-left focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-agri-forest ${active ? "font-bold" : ""}`}
                      >
                        <span aria-hidden className="size-3.5 shrink-0 border border-agri-muted/50" style={{ background: fillOf(r.level) }} />
                        {r.name}
                      </button>
                    </th>
                    {r.value === null ? (
                      <td colSpan={isTotal ? 2 : 1} className="pr-2 text-right text-sm text-agri-muted">{NO_DATA}</td>
                    ) : (
                      <>
                        <td className="text-right tabular-nums last:pr-2">{formatNumber(r.value)}</td>
                        {isTotal && <td className="pr-2 text-right tabular-nums">{formatShare(r.share)}</td>}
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
                  {isTotal && <td className="pr-2 text-right tabular-nums">100%</td>}
                </tr>
              </tfoot>
            )}
          </table>

          <div className="mt-4 space-y-2 text-sm leading-relaxed">
            <p>
              Източник:{" "}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-agri-forest underline underline-offset-2">
                {source.name}
              </a>
              , публикуван на {source.publishedAt.split("-").reverse().join(".")} г.
            </p>
            <p className="text-agri-muted">{indicator.id === "production" ? crop.productionScope : "Само открити площи, без оранжериите."}{" "}
              {indicator.unit !== indicator.sourceUnit && `Преизчислено от ${indicator.sourceUnit}. `}
              {STATUS[dataset.status]}</p>
            <p className="text-agri-muted">
              Районите са шестте статистически района (NUTS 2), в сила до 31.12.2026 г. Границите са опростени, по geoBoundaries.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function Swatch({ fill, label }: { fill: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className="size-4 shrink-0 border border-agri-muted/50" style={{ background: fill }} />
      {label}
    </li>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange?: (value: string) => void }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="h-12 w-full truncate rounded border border-agri-muted bg-white pl-1.5 text-base sm:pl-2 focus-visible:outline-3 focus-visible:outline-agri-green"
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </div>
  );
}
