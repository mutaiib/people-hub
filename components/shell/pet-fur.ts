// Soft fur edges for Biscuit's drawings (006 Story 12 check 37). A shape is given as a closed
// outline `at(t)`, t from 0 to 1 going clockwise on screen; each tuft zone swaps that stretch of
// outline for a row of small swept tufts, and the rest stays a smooth curve. The result is one plain
// path, worked out once per render: no filter, so the pet costs no more to draw while it moves.

export type Point = readonly [number, number];
export type Outline = (t: number) => Point;
/**
 * A stretch of outline (from, to: 0 to 1) that gets `count` tufts reaching `depth` units out. The
 * tufts lean the way the outline runs; `lean: -1` turns them back, so a pair of cheeks can mirror.
 */
export type Tufts = { from: number; to: number; count: number; depth: number; lean?: 1 | -1 };

/** An ellipse, starting at its right edge and going clockwise (down first). */
export function ellipse(cx: number, cy: number, rx: number, ry: number): Outline {
  return (t) => [cx + rx * Math.cos(t * 2 * Math.PI), cy + ry * Math.sin(t * 2 * Math.PI)];
}

/** A closed run of cubic curves, from a start point, each [c1x, c1y, c2x, c2y, x, y]. */
export function cubics(start: Point, curves: readonly (readonly [number, number, number, number, number, number])[]): Outline {
  return (t) => {
    const scaled = (((t % 1) + 1) % 1) * curves.length;
    const index = Math.min(curves.length - 1, Math.floor(scaled));
    const u = scaled - index;
    const from = index === 0 ? start : ([curves[index - 1][4], curves[index - 1][5]] as const);
    const [ax, ay, bx, by, x, y] = curves[index];
    const v = 1 - u;
    return [
      v * v * v * from[0] + 3 * v * v * u * ax + 3 * v * u * u * bx + u * u * u * x,
      v * v * v * from[1] + 3 * v * v * u * ay + 3 * v * u * u * by + u * u * u * y,
    ];
  };
}

const n = (value: number) => (Math.round(value * 100) / 100).toString();

/** The outward normal at t (unit length), for a clockwise outline. */
function normal(at: Outline, t: number): Point {
  const [x0, y0] = at(t - 0.001);
  const [x1, y1] = at(t + 0.001);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy) || 1;
  return [dy / length, -dx / length];
}

function out(at: Outline, t: number, by: number): Point {
  const [x, y] = at(t);
  const [nx, ny] = normal(at, t);
  return [x + nx * by, y + ny * by];
}

/** The outline as one closed path, with tufts in the given zones (which must not overlap). */
export function furPath(at: Outline, tufts: readonly Tufts[], samples = 48): string {
  const zones = [...tufts].sort((a, b) => a.from - b.from);
  const start = zones.length > 0 ? zones[0].from : 0;
  const parts: string[] = [];
  const [sx, sy] = at(start);
  parts.push(`M${n(sx)} ${n(sy)}`);
  const step = 1 / samples;
  // A smooth stretch from a to b, through points every `step`, as Catmull-Rom curves.
  const smooth = (a: number, b: number) => {
    const count = Math.max(1, Math.ceil((b - a) / step));
    const width = (b - a) / count;
    for (let i = 0; i < count; i += 1) {
      const t1 = a + i * width;
      const t2 = t1 + width;
      const [p0, p1, p2, p3] = [at(t1 - width), at(t1), at(t2), at(t2 + width)];
      const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      parts.push(`C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p2[0])} ${n(p2[1])}`);
    }
  };
  zones.forEach((zone, index) => {
    for (let i = 0; i < zone.count; i += 1) {
      const t0 = zone.from + ((zone.to - zone.from) * i) / zone.count;
      const t1 = zone.from + ((zone.to - zone.from) * (i + 1)) / zone.count;
      const span = t1 - t0;
      // Each tuft swells out, sweeps to a soft point past its middle, and tucks back in.
      const back = zone.lean === -1;
      const c1 = out(at, t0 + span * (back ? 0.14 : 0.3), zone.depth * (back ? 0.15 : 0.5));
      const tip = out(at, t0 + span * (back ? 0.32 : 0.68), zone.depth);
      const c2 = out(at, t0 + span * (back ? 0.7 : 0.86), zone.depth * (back ? 0.5 : 0.15));
      const [ex, ey] = at(t1);
      parts.push(`Q${n(c1[0])} ${n(c1[1])} ${n(tip[0])} ${n(tip[1])}`, `Q${n(c2[0])} ${n(c2[1])} ${n(ex)} ${n(ey)}`);
    }
    const next = index + 1 < zones.length ? zones[index + 1].from : start + 1;
    if (next > zone.to) smooth(zone.to, next);
  });
  if (zones.length === 0) smooth(0, 1);
  parts.push("Z");
  return parts.join(" ");
}
