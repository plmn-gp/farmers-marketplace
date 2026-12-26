export type Boundaries = { features: { properties: { code: string }; geometry: { coordinates: number[][][][] } }[] };
export type Shape = { code: string; path: string; label: [number, number]; bounds: [number, number, number, number] };

const WIDTH = 360;
const PAD = 6;

/** Nudges, in viewBox units, for regions whose centroid sits on a border. */
const LABEL_SHIFT: Record<string, [number, number]> = { BG32: [-22, 8] };

/** Projects longitude-first coordinates to Web Mercator paths in a 360-unit wide viewBox. */
export function toShapes(boundaries: Boundaries) {
  const mercator = ([lng, lat]: number[]) => [(lng * Math.PI) / 180, -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))];
  const features = boundaries.features.map((f) => ({
    code: f.properties.code,
    rings: f.geometry.coordinates.flatMap((polygon) => polygon.map((ring) => ring.map(mercator))),
  }));
  const all = features.flatMap((f) => f.rings.flat());
  const minX = Math.min(...all.map((p) => p[0]));
  const maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const maxY = Math.max(...all.map((p) => p[1]));
  const scale = (WIDTH - 2 * PAD) / (maxX - minX);
  const place = ([x, y]: number[]) => [PAD + (x - minX) * scale, PAD + (y - minY) * scale];

  const shapes: Shape[] = features.map(({ code, rings }) => {
    const placed = rings.map((ring) => ring.map(place));
    const path = placed.map((ring) => `M${ring.slice(0, -1).map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}Z`).join("");
    const [x, y] = centroid(placed[0]);
    const [dx, dy] = LABEL_SHIFT[code] ?? [0, 0];
    const points = placed.flat();
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    return { code, path, label: [x + dx, y + dy], bounds: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
  return { shapes, width: WIDTH, height: Math.ceil((maxY - minY) * scale + 2 * PAD) };
}

function centroid(ring: number[][]): [number, number] {
  let area = 0, x = 0, y = 0;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
    const cross = ax * by - bx * ay;
    area += cross;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
  }
  return [Math.round((x / (3 * area)) * 10) / 10, Math.round((y / (3 * area)) * 10) / 10];
}
