"use client";

import { useId, useState } from "react";
import { fillOf, LIGHT, YELLOW } from "./palette";
import type { MapGeometry } from "./region-map";
import { comparableIndicator, formatRegionalRank, regionalRank, compareIndicators, formatNumber, formatShare, formatValue } from "./statistics";
import type { Crop, Dataset, Indicator, Row } from "./statistics";

export function ComparisonMap({ dataset, datasets, crop, indicator, row, rows, map, onSelect, onYear, onIndicator }: {
  dataset: Dataset; datasets: Dataset[]; crop: Crop; indicator: Indicator;
  row: Row; rows: Row[]; map: MapGeometry; onSelect:(code:string)=>void; onYear:(year:string)=>void; onIndicator:(id:Indicator["id"])=>void;
}) {
  const id = useId();
  const [mode, setMode] = useState("single");
  const [year, setYear] = useState("");
  const [region, setRegion] = useState("");
  const editions = datasets.filter((d) => comparableIndicator(dataset,d,crop.id,indicator.id));
  const years = editions.filter((d) => d.year !== dataset.year);
  const before = years.find((d) => String(d.year) === year) ?? years.find((d) => d.year < dataset.year) ?? years[0];
  const other = rows.find((r) => r.code === region && r.code !== row.code) ?? rows.find((r) => r.code !== row.code);
  const active = mode === "years" && !before ? "single" : mode;
  const oldCrop = before?.crops.find((c) => c.id === crop.id);
  const oldIndicator = before?.indicators.find((i) => i.id === indicator.id);
  const raw = oldCrop?.[indicator.id]?.values[row.code];
  const oldValue = raw == null || !oldIndicator ? null : raw * oldIndicator.factor;
  const pair = [row,other].filter((r):r is Row => !!r);
  const selectedShape = map.shapes.find((shape)=>shape.code===row.code);
  const shapes = pair.map((r) => map.shapes.find((s) => s.code === r.code));
  const scale = Math.min(map.width * .4 / Math.max(...shapes.map((s) => s ? s.bounds[2]-s.bounds[0] : 0),1), map.height * .6 / Math.max(...shapes.map((s) => s ? s.bounds[3]-s.bounds[1] : 0),1));
  const maximum = Math.max(oldValue ?? 0,row.value ?? 0,1);
  const control = "mt-1 min-h-11 w-full min-w-0 rounded-lg border border-agri-line bg-white px-2 text-sm text-agri-ink";
  const metrics = active === "years" && before
    ? compareIndicators(before,dataset,crop.id,row.code,row.code)
    : compareIndicators(dataset,dataset,crop.id,row.code,other?.code ?? "");
  const signed = (value:number, precision=1) => (value>0 ? "+":"")+formatNumber(value,precision);
  const rankLabel = (values:Record<string,number|null> | undefined, code:string) => {
    const result = regionalRank(values ?? {},code);
    return formatRegionalRank(result.rank,indicator.name);
  };
  const unavailableYears = datasets.some((d)=>d.year!==dataset.year && d.geoLevel===dataset.geoLevel && !comparableIndicator(dataset,d,crop.id,indicator.id));
  const yearEntries = [{year:before?.year,value:oldValue,rank:rankLabel(oldCrop?.[indicator.id]?.values,row.code)},{year:dataset.year,value:row.value,rank:rankLabel(crop[indicator.id]?.values,row.code)}];
  return <div className="mt-3">
    <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Режим на картата">
      {[["single","Цяла карта"],["regions",dataset.geoLevel === "ADM1" ? "Сравни области" : "Сравни райони"],...(years.length ? [["years","Сравни години"]] : [])].map(([value,label]) => <button key={value} type="button" aria-pressed={active === value}
        onClick={() => {if(value === "regions" && other) setRegion(other.code); setMode(value);}}
        className={`min-h-10 rounded-full border px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${active === value ? "border-agri-forest bg-agri-forest text-white" : "border-agri-line bg-white text-agri-forest hover:bg-agri-surface"}`}>{label}</button>)}
    </div>
    {unavailableYears && <p className="mb-3 text-xs text-agri-muted">Някои години не се предлагат: показателят липсва или обхватът е различен.{crop.id === "silage-maize" && " От 2025 г. тази група включва и енергийни цели."}{crop.id === "melons" && " Общото производство има различен оранжериен обхват от 2025 г."}</p>}
    {dataset.geoLevel === "ADM1" && !years.length && <p className="mb-3 text-xs text-agri-muted">По области е налична само 2023 г.; няма съпоставима втора година.</p>}
    <div aria-hidden={active === "single"} inert={active === "single"} className={`grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none ${active === "single" ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}><div className="min-h-0 overflow-hidden"><div className="mb-4 grid grid-cols-2 gap-3">
      {active === "regions" ? <>
        <label htmlFor={`${id}-a`} className="text-sm font-medium">{dataset.geoLevel === "ADM1" ? "Област А" : "Район А"}<select id={`${id}-a`} value={row.code} onChange={(e)=>onSelect(e.target.value)} className={control}>{rows.map((r)=><option key={r.code} value={r.code}>{r.name}</option>)}</select></label>
        <label htmlFor={`${id}-b`} className="text-sm font-medium">{dataset.geoLevel === "ADM1" ? "Област Б" : "Район Б"}<select id={`${id}-b`} value={other?.code ?? ""} onChange={(e)=>setRegion(e.target.value)} className={control}>{rows.filter((r)=>r.code!==row.code).map((r)=><option key={r.code} value={r.code}>{r.name}</option>)}</select></label>
        <p className="col-span-2 text-sm text-agri-muted">{dataset.year} г. · {crop.crop} · {indicator.name}</p>
      </> : <>
        <label htmlFor={`${id}-region`} className="col-span-2 text-sm font-medium">Район<select id={`${id}-region`} value={row.code} onChange={(e)=>onSelect(e.target.value)} className={control}>{rows.map((r)=><option key={r.code} value={r.code}>{r.name}</option>)}</select></label>
        <label htmlFor={`${id}-a`} className="text-sm font-medium">Година А<select id={`${id}-a`} value={before?.year} onChange={(e)=>setYear(e.target.value)} className={control}>{years.map((d)=><option key={d.year} value={d.year}>{d.year}</option>)}</select></label>
        <label htmlFor={`${id}-b`} className="text-sm font-medium">Година Б<select id={`${id}-b`} value={dataset.year} onChange={(e)=>onYear(e.target.value)} className={control}>{editions.filter((d)=>d.year!==before?.year).map((d)=><option key={d.year} value={d.year}>{d.year}</option>)}</select></label>
      </>}
    </div></div></div>
    <div className="relative isolate" aria-label="Визуално сравнение">
      <svg viewBox={`0 0 ${map.width} ${map.height+40}`} className="block w-full overflow-visible" role="group" aria-label={active === "single" ? "Карта по региони" : active === "regions" ? "Сравнение на два региона" : "Регион на графиката"}>
        {map.shapes.map((shape) => {
          const item = rows.find((r)=>r.code===shape.code);
          if(!item) return null;
          const index = pair.findIndex((r)=>r.code===shape.code);
          const visible = active === "single" || (active === "regions" ? index>=0 : shape.code===row.code);
          const [left,top,right,bottom]=shape.bounds;
          const small = Math.min(42/(right-left),30/(bottom-top));
          const s = active === "regions" && index>=0 ? scale : active === "years" && shape.code===row.code ? small : 1;
          const cx = active === "regions" ? map.width*(index===0 ? .25 : .75) : map.width-25;
          const cy = active === "regions" ? map.height*.48 : 19;
          const transform = active !== "single" && visible ? `translate(${cx-(left+right)/2*s}px, ${cy-(top+bottom)/2*s}px) scale(${s})` : "translate(0px, 0px) scale(1)";
          return <g key={shape.code} style={{transform,opacity:visible ? 1:0,transformOrigin:"0 0"}} className="agri-region-flight" aria-hidden={!visible}>
            <path d={shape.path} fill={fillOf(LIGHT,item.level)} stroke={active !== "single" || shape.code===row.code ? YELLOW : "white"} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round"
              aria-pressed={active === "single" ? shape.code===row.code : undefined} role={active === "single" ? "button" : "img"} tabIndex={active === "single" ? 0:-1} aria-label={`${item.name}: ${formatValue(item.value,indicator.unit,indicator.precision)}`}
              onClick={()=>{if(active === "single")onSelect(shape.code);}}
              onKeyDown={(e)=>{if(active === "single" && (e.key==="Enter" || e.key===" ")){e.preventDefault();onSelect(shape.code);}}}
              className="outline-none focus-visible:stroke-agri-yellow focus-visible:[stroke-width:4]" />
          </g>;
        })}
        {selectedShape && <path
          data-selected-outline="true"
          d={selectedShape.path}
          fill="none" stroke={YELLOW} strokeWidth={2.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round"
          pointerEvents="none" aria-hidden="true"
          style={{opacity:active === "single" ? 1:0}}
          className="transition-opacity duration-200 motion-reduce:transition-none"
        />}
        <g aria-hidden="true" pointerEvents="none" style={{opacity:active === "single" ? 1:0}} className="transition-opacity duration-200 motion-reduce:transition-none">
          {map.shapes.length<=6 && map.shapes.map((shape)=>{const r=rows.find((r)=>r.code===shape.code);return r && <text key={shape.code} x={shape.label[0]} y={shape.label[1]} textAnchor="middle" dominantBaseline="central" fontWeight={700} fontSize={12} fill={LIGHT.textOn(r.level)}>{r.value===null ? "–":formatNumber(r.value,indicator.precision)}</text>;})}
        </g>
      </svg>
      <div aria-live="polite" className={`absolute inset-x-0 bottom-2 grid grid-cols-2 gap-3 text-center transition-opacity duration-300 motion-reduce:transition-none ${active === "regions" ? "opacity-100 delay-300" : "pointer-events-none opacity-0"}`} aria-hidden={active !== "regions"}>
        {pair.map((r,index)=><div key={index}><p className="text-sm font-medium text-agri-forest">{r.name}</p><p className="text-xs text-agri-muted">{dataset.year} г.</p><p className="mt-1 text-lg font-bold tabular-nums text-agri-forest sm:text-2xl">{formatValue(r.value,indicator.unit,indicator.precision)}</p><p className="mt-1 text-xs text-agri-muted">{rankLabel(crop[indicator.id]?.values,r.code)}</p></div>)}
      </div>
      <figure aria-hidden={active !== "years"} className={`absolute inset-0 flex flex-col transition-[opacity,transform] duration-500 motion-reduce:transition-none ${active === "years" ? "translate-y-0 opacity-100 delay-300" : "pointer-events-none translate-y-3 opacity-0"}`}>
        <figcaption className="pr-16 text-sm font-bold text-agri-forest">{row.name}<span className="mt-1 block text-xs font-normal text-agri-muted">{crop.crop} · {indicator.name}</span></figcaption>
        <div className="mt-6 grid min-h-0 flex-1 grid-cols-2 items-end gap-6 border-b border-agri-line px-6 pb-0 sm:gap-12 sm:px-12">
          {yearEntries.map((entry,index)=><div key={index} className="flex h-full min-h-0 flex-col justify-end text-center"><p className="mb-2 text-sm font-bold tabular-nums text-agri-forest">{formatValue(entry.value,indicator.unit,indicator.precision)}</p><div aria-hidden="true" className={`mx-auto w-full max-w-24 rounded-t-lg transition-[height] duration-700 motion-reduce:transition-none ${index ? "border-t-4 border-agri-yellow bg-agri-forest" : "bg-agri-forest/45"}`} style={{height:active === "years" ? `${(entry.value ?? 0)/maximum*65}%`:0}} /></div>)}
        </div>
        <div className="grid grid-cols-2 gap-6 px-6 pt-2 text-center text-sm font-medium sm:gap-12 sm:px-12">{yearEntries.map((entry,index)=><p key={index}>Година {index ? "Б":"А"} · {entry.year}<span className="mt-1 block text-xs text-agri-muted">{entry.rank}</span></p>)}</div>
        <p className="mt-2 text-xs text-agri-muted">Скалата започва от 0 {indicator.unit}.</p>
      </figure>
    </div>
    {active !== "single" && <section aria-label="Всички показатели за сравнението" className="mt-5 border-t border-agri-line pt-4">
      <h3 className="font-bold text-agri-forest">Сравнението в детайли</h3>
      <p className="mt-1 text-sm text-agri-muted">Избери показател от таблицата за визуализацията. Разликата е Б − А; процентът е спрямо А.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">{crop.crop} · всички налични показатели</caption>
          <thead><tr className="border-b-2 border-agri-forest text-left">
            <th scope="col" className="w-[27%] py-2 pr-2">Показател</th>
            <th scope="col" className="w-[23%] px-1 py-2">А · {active === "years" ? before?.year : row.name}</th>
            <th scope="col" className="w-[23%] px-1 py-2">Б · {active === "years" ? dataset.year : other?.name}</th>
            <th scope="col" className="w-[27%] py-2 pl-1">Разлика</th>
          </tr></thead>
          <tbody>{metrics.map((metric)=><tr key={metric.indicator.id} className={`border-b border-agri-line ${indicator.id===metric.indicator.id ? "bg-agri-yellow/15":""}`}>
            <th scope="row" className="py-3 pr-2 text-left"><button type="button" aria-pressed={indicator.id===metric.indicator.id} onClick={()=>onIndicator(metric.indicator.id)} className="min-h-11 text-left font-medium text-agri-forest underline decoration-agri-forest/30 underline-offset-4 focus-visible:outline-2 focus-visible:outline-agri-forest">{metric.indicator.name}</button></th>
            {[{value:metric.valueA,share:metric.shareA},{value:metric.valueB,share:metric.shareB}].map((item,index)=><td key={index} className="break-words px-1 py-3 align-top tabular-nums"><span className="font-semibold">{formatValue(item.value,metric.indicator.unit,metric.indicator.precision)}</span>{item.share!==null && <span className="mt-1 block text-xs text-agri-muted">{formatShare(item.share)} от страната</span>}</td>)}
            <td className="break-words py-3 pl-1 align-top tabular-nums"><span className="font-semibold">{metric.absolute===null ? "Няма публични данни" : signed(metric.absolute,metric.indicator.precision)+" "+metric.indicator.unit}</span><span className="mt-1 block text-xs text-agri-muted">{metric.percent===null ? "Процентът е недостъпен" : signed(metric.percent)+"%"}</span></td>
          </tr>)}</tbody>
        </table>
      </div>
      {dataset.sector === "Зеленчуци" && crop.id === "tomatoes" && <p className="mt-3 text-xs leading-relaxed text-agri-muted">Производството на домати включва открити площи и оранжерии; площта и средният добив са само за открити площи. Затова общото производство не се изчислява като площ × среден добив.</p>}
      <p className="mt-2 text-xs text-agri-muted">Липсващите стойности не са нули. При нулева стойност в А процентна разлика не се изчислява. Дял от страната се показва само за общи количества.</p>
    </section>}
    {active === "years" && before && <details className="mt-3 text-sm text-agri-muted"><summary className="cursor-pointer">Източници за сравнението</summary>{[before,dataset].map((d)=><div key={d.year} className="mt-2"><a href={d.source.url} className="text-agri-forest underline" target="_blank" rel="noopener noreferrer">{d.year} г. · {d.source.name}</a>{d.qualityNotes?.map((note)=><p key={note}>{note}</p>)}</div>)}</details>}
  </div>;
}
