"use client";

import { useState } from "react";
import type { Crop, Dataset, Indicator, Row } from "./statistics";
import { NO_DATA } from "./statistics";

type Props = { dataset: Dataset; crop: Crop; indicator: Indicator; rows: Row[]; country: number | null; regionCode: string };

export function DataActions({ dataset, crop, indicator, rows, country, regionCode }: Props) {
  const [message, setMessage] = useState("");
  const download = () => {
    const quote = (value: string | number | null) => '"' + String(value ?? NO_DATA).replaceAll('"', '""') + '"';
    const common = [dataset.year, crop.crop, indicator.name, indicator.unit];
    const provenance = [dataset.boundaryVersion, dataset.source.name, dataset.source.url, dataset.source.publishedAt, dataset.source.importedAt, dataset.status];
    const records = [
      ["Година", dataset.itemLabel ?? "Култура", "Показател", "Единица", "Код", "Район", "Стойност", "Дял от страната (%)", "Версия на границите", "Източник", "URL", "Дата на публикация", "Дата на импорт", "Статус"],
      ...rows.map((row) => [...common, row.code, row.name, row.value, row.share === null ? null : Number((row.share * 100).toFixed(4)), ...provenance]),
      [...common, "BG", "България", country, indicator.kind === "total" && country !== null && country > 0 ? 100 : null, ...provenance],
    ];
    const csv = "\uFEFF" + records.map((record) => record.map(quote).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "agri-data-" + dataset.year + "-" + crop.id + "-" + indicator.id + ".csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const share = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("kultura", crop.id);
    url.searchParams.set("pokazatel", indicator.id);
    url.searchParams.set("godina", String(dataset.year));
    url.searchParams.set("raion", regionCode);
    url.searchParams.set("nivo", dataset.geoLevel);
    // Keep the address usable even where the clipboard is unavailable.
    window.history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url.toString());
      setMessage("Връзката е копирана.");
    } catch {
      setMessage("Копирай адреса от браузъра, за да споделиш картата.");
    }
  };
  const button = "min-h-12 rounded border border-agri-forest px-4 font-medium text-agri-forest focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-agri-forest";
  return <div className="mt-4">
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={download} className={button}>Изтегли CSV</button>
      <button type="button" onClick={share} className={button}>Копирай връзка</button>
    </div>
    <p role="status" className="mt-2 text-sm">{message}</p>
  </div>;
}
