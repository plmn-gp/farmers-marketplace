// Merges the 28 provinces bundled with the mobile app into the six NUTS 2
// regions used until 31 December 2026. Run: node src/agri-data/scripts/build-regions.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const regions = JSON.parse(readFileSync(new URL('../data/regions.json', import.meta.url), 'utf8'));
const provinces = JSON.parse(readFileSync(new URL('../../../mobile/src/data/bulgaria-provinces.json', import.meta.url), 'utf8'));
const TOLERANCE = 0.004; // degrees, roughly 400 m

const key = p => p.join(',');
const point = k => k.split(',').map(Number);
const ringsOf = g => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flat();

function outline(codes) {
  const edges = new Map();
  for (const code of codes) {
    const feature = provinces.features.find(f => f.properties.code === code);
    if (!feature) throw new Error(`Missing province ${code}`);
    for (const ring of ringsOf(feature.geometry)) {
      for (let i = 1; i < ring.length; i++) {
        const a = key(ring[i - 1]), b = key(ring[i]);
        if (a === b) continue;
        // An edge walked in both directions is a border between two member provinces.
        if (!edges.delete(`${b}|${a}`)) edges.set(`${a}|${b}`, [a, b]);
      }
    }
  }
  const next = new Map();
  for (const [a, b] of edges.values()) next.set(a, [...(next.get(a) ?? []), b]);
  const rings = [];
  for (const start of next.keys()) {
    while (next.get(start)?.length) {
      const ring = [start];
      let at = start;
      do {
        at = next.get(at)?.pop();
        if (!at) throw new Error('Open ring: province borders do not line up');
        ring.push(at);
      } while (at !== start);
      rings.push(ring);
    }
  }
  return rings;
}

function simplify(points) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points.at(-1);
  const length = Math.hypot(bx - ax, by - ay);
  let far = 0, index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const d = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
    if (d > far) { far = d; index = i; }
  }
  if (far <= TOLERANCE) return [points[0], points.at(-1)];
  return [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))];
}

const outlines = regions.map(r => outline(r.provinces));
const owners = new Map();
outlines.forEach((rings, i) => rings.flat().forEach(k => owners.set(k, new Set([...(owners.get(k) ?? []), i]))));
const owner = k => [...owners.get(k)].sort().join();

// Simplify each shared border once, in one direction, so neighbours stay flush.
function simplifyRing(ring) {
  const open = ring.slice(0, -1);
  const isNode = open.map((k, i) => owner(k) !== owner(open.at(i - 1)) || owner(k) !== owner(open[(i + 1) % open.length]));
  const first = Math.max(0, isNode.indexOf(true));
  const turned = [...open.slice(first), ...open.slice(0, first), open[first]];
  const nodes = [...isNode.slice(first), ...isNode.slice(0, first), true];
  const out = [];
  let from = 0;
  for (let i = 1; i < turned.length; i++) {
    if (!nodes[i]) continue;
    const arc = turned.slice(from, i + 1);
    const flip = arc[0] > arc.at(-1);
    const line = simplify((flip ? arc.toReversed() : arc).map(point));
    out.push(...(flip ? line.toReversed() : line).slice(0, -1));
    from = i;
  }
  return [...out, out[0]].map(p => p.map(n => Number(n.toFixed(4))));
}

const area = ring => Math.abs(ring.slice(1).reduce((t, [x, y], i) => t + ring[i][0] * y - x * ring[i][1], 0) / 2);
const features = regions.map((r, i) => {
  const rings = outlines[i].map(simplifyRing).filter(ring => ring.length > 3);
  console.log(r.code, rings.map(ring => `${ring.length} pts, ${area(ring).toFixed(4)} deg2`).join(' / '));
  return { type: 'Feature', properties: { code: r.code, name: r.name }, geometry: { type: 'MultiPolygon', coordinates: rings.map(ring => [ring]) } };
});
writeFileSync(new URL('../data/nuts2-boundaries.json', import.meta.url), JSON.stringify({ type: 'FeatureCollection', features }) + '\n');
