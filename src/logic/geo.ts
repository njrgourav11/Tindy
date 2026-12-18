import type { Point } from './types';

/** Road distance estimate in km between two grid points (straight line x 1.25 road factor). */
export function roadDistanceKm(a: Point, b: Point): number {
  const d = Math.hypot(a.x - b.x, a.y - b.y) * 1.25;
  return Math.round(d * 10) / 10;
}

/** Simple city-block route between two points, used to draw maps. */
export function blockRoute(a: Point, b: Point): Point[] {
  const midY = (a.y + b.y) / 2;
  return [a, { x: a.x, y: midY }, { x: b.x, y: midY }, b];
}

/** Sample a polyline into `n` evenly spaced points (for animation). */
export function samplePolyline(points: Point[], n: number): Point[] {
  if (points.length === 0) return [];
  if (points.length === 1 || n < 2) return [points[0]!];
  const segs: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1]!;
    const q = points[i]!;
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    segs.push(len);
    total += len;
  }
  if (total === 0) return Array.from({ length: n }, () => points[0]!);
  const out: Point[] = [];
  for (let k = 0; k < n; k++) {
    let target = (k / (n - 1)) * total;
    let i = 0;
    while (i < segs.length - 1 && target > segs[i]!) {
      target -= segs[i]!;
      i++;
    }
    const p = points[i]!;
    const q = points[i + 1]!;
    const f = segs[i]! === 0 ? 0 : Math.min(1, target / segs[i]!);
    out.push({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f });
  }
  return out;
}
