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
  label: string;
  tone: "light" | "dark";
  selected: string;
  onSelect: (code: string) => void;
};

/** The selected region is outlined on white and filled yellow on dark green. */
export function RegionMap({ map, rows, unit, label, tone, selected, onSelect }: Props) {
  const theme = tone === "dark" ? DARK : LIGHT;
  const outline = map.shapes.find((s) => s.code === selected)?.path;
  const items = map.shapes.flatMap((shape) => {
    const row = rows.find((r) => r.code === shape.code);
    return row ? [{ shape, row, filled: tone === "dark" && shape.code === selected }] : [];
  });

  return (
    <svg viewBox={`0 0 ${map.width} ${map.height}`} className="block w-full select-none" role="img" aria-label={label}>
      {items.map(({ shape, row, filled }) => (
        <path
          key={shape.code}
          d={shape.path}
          fill={filled ? YELLOW : fillOf(theme, row.level)}
          stroke={theme.stroke}
          strokeWidth={1.3}
          strokeLinejoin="round"
          className="cursor-pointer transition-[fill] duration-200 hover:brightness-95 motion-reduce:transition-none"
          onClick={() => onSelect(shape.code)}
        >
          <title>{`${row.name}: ${formatValue(row.value, unit)}`}</title>
        </path>
      ))}
      <g pointerEvents="none">
        {tone === "light" && (
          <>
            <path d={outline} fill="none" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
            <path d={outline} fill="none" stroke={YELLOW} strokeWidth={2.5} strokeLinejoin="round" />
          </>
        )}
        {items.map(({ shape, row, filled }) => {
          const halo = tone === "light" && row.level !== null && row.level > 1;
          return (
            <text
              key={shape.code}
              x={shape.label[0]}
              y={shape.label[1]}
              textAnchor="middle"
              dominantBaseline="central"
              fontWeight={700}
              fill={filled ? INK : theme.textOn(row.level)}
              stroke={halo ? LIGHT.fills[3] : "none"}
              strokeWidth={3}
              paintOrder="stroke"
              className="text-[15px] lg:text-[13px]"
            >
              {row.value === null ? "–" : formatNumber(row.value)}
            </text>
          );
        })}
      </g>
    </svg>
  );
}
