"use client";

import { DARK, fillOf, INK, LIGHT, YELLOW } from "./palette";
import type { Shape } from "./projection";
import { formatNumber, formatValue } from "./statistics";
import type { Row } from "./statistics";

export type MapGeometry = { shapes: Shape[]; width: number; height: number };

type Props = {
  map: MapGeometry;
  rows: Row[];
  unit: string;
  precision?: number;
  label: string;
  tone: "light" | "dark";
  selected: string;
  onSelect: (code: string) => void;
};

/** Outline selection without replacing the statistical colour. */
export function RegionMap({ map, rows, unit, precision, label, tone, selected, onSelect }: Props) {
  const theme = tone === "dark" ? DARK : LIGHT;
  const outline = map.shapes.find((s) => s.code === selected)?.path;
  const items = map.shapes.flatMap((shape) => {
    const row = rows.find((r) => r.code === shape.code);
    return row ? [{ shape, row }] : [];
  });

  return (
    <svg viewBox={`0 0 ${map.width} ${map.height}`} className="block w-full select-none" role="group" aria-label={label}>
      {items.map(({ shape, row }) => (
        <path
          key={shape.code}
          d={shape.path}
          fill={fillOf(theme, row.level)}
          stroke={theme.stroke}
          strokeWidth={1.3}
          strokeLinejoin="round"
          role="button"
          tabIndex={0}
          style={{ outline: "none" }}
          aria-label={row.name + (map.shapes.length > 6 ? ": " : " район: ") + formatValue(row.value, unit, precision)}
          aria-pressed={shape.code === selected}
          className="cursor-pointer focus-visible:outline-none focus-visible:stroke-agri-yellow focus-visible:[stroke-width:5]"
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect(shape.code);
            }
          }}
          onClick={() => onSelect(shape.code)}
        >
          <title>{`${row.name}: ${formatValue(row.value, unit, precision)}`}</title>
        </path>
      ))}
      <g pointerEvents="none" aria-hidden="true">
        {outline && (
          <path d={outline} fill="none" stroke={tone === "dark" ? YELLOW : INK} strokeWidth={2} strokeLinejoin="round" />
        )}
        {items.length <= 6 && items.map(({ shape, row }) => {
          const halo = row.level !== null && row.level > 1;
          return (
            <text
              key={shape.code}
              x={shape.label[0]}
              y={shape.label[1]}
              textAnchor="middle"
              dominantBaseline="central"
              fontWeight={700}
              fill={theme.textOn(row.level)}
              stroke={halo ? LIGHT.fills[3] : "none"}
              strokeWidth={3}
              paintOrder="stroke"
              className="text-[15px] lg:text-[13px]"
            >
              {row.value === null ? "–" : formatNumber(row.value, precision)}
            </text>
          );
        })}
      </g>
    </svg>
  );
}
