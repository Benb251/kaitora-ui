import type { Pen, Point } from './dragonScene';

const { sin, cos, PI, atan2 } = Math;
const fract = (v: number) => v - Math.floor(v);
const random = (v: number) => fract(sin(v * 83.17 + 7.21) * 43578.14);

/** Island coordinates only. Ten bands and 75 leaf/glow sprites per frame. */
export function drawDeer(p: Pen, t: number) {
  // Air spills around the silhouette instead of crossing the face or title.
  for (let lane = 0; lane < 4; lane++) {
    const side = lane % 2 ? 1 : -1;
    const lower = lane > 1;
    const path = (u: number): Point => {
      const a = u * PI;
      return [
        249 + side * (142 + 91 * sin(a) + 6 * sin(t * 0.63 + a + lane)),
        (lower ? 371 : 241) - (lower ? 66 : 72) * cos(a) + 5 * sin(t * 0.72 + lane),
      ];
    };
    p.band(path, lower ? 20 : 23, lower ? 0.68 : 0.77, 31 + lane);
    for (let i = 0; i < 12; i++) {
      const seed = lane * 29 + i;
      const u = fract(random(seed) + t * (0.048 + random(seed + 71) * 0.045));
      const [x, y] = path(u);
      const [nx, ny] = path(Math.min(1, u + 0.002));
      const flutter = sin(t * (1.1 + random(seed + 2)) + seed);
      const drift = (random(seed + 4) - 0.5) * 33;
      const fade = sin(PI * u) ** 0.8;
      if (i % 3 === 0) {
        p.leaf(x + drift, y + flutter * 8, 7 + random(seed + 9) * 5,
          fade * (0.94 + random(seed + 3) * 0.28), atan2(ny - y, nx - x) + flutter * 0.55);
      } else {
        p.shine(x + drift, y + flutter * 9, 2.8 + random(seed + 11) * 4.1,
          fade * (0.18 + random(seed + 13) * 0.33));
      }
    }
  }
  // Eave caustics follow the broad, shallow roof rims; no full-building wash.
  for (let roof = 0; roof < 4; roof++) {
    const half = 59 + roof * 17;
    const y = 50 + roof * 34;
    const eave = (u: number): Point => [249 + (u * 2 - 1) * half, y + 5 * sin(PI * u)];
    const shimmer = 0.5 + 0.5 * sin(t * 1.26 - roof * 0.8);
    p.band(eave, 3.4, 0.19 + shimmer * 0.15, 41 + roof);
    for (let i = 0; i < 5; i++) {
      const u = fract(i / 5 + t * 0.049 + roof * 0.17);
      const [x, ey] = eave(u);
      p.shine(x, ey, 5 + 2 * sin(t + i), sin(PI * u) * (0.12 + shimmer * 0.22));
    }
  }
  // The turn radius must exceed the ribbon half-width to avoid overlapping triangles.
  for (const side of [-1, 1]) {
    const path = (u: number): Point => [
      246 + side * (108 + 62 * sin(PI * u)),
      132 - 41 * cos(PI * u) + 5 * sin(t + side),
    ];
    p.band(path, 12, 0.48, side * 39);
    const k = fract(t * 0.16 + side * 0.3);
    const [x, y] = path(k);
    p.leaf(x, y, 10, sin(PI * k), atan2(41 * sin(PI * k), side * 62 * cos(PI * k)));
    p.shine(246 + side * 101, 78, 54, 0.24 + 0.12 * sin(t + side));
  }
  p.shine(246, 195, 66, 0.25 + 0.045 * sin(t * 1.1));
  p.shine(91, 347, 43, 0.07 + 0.025 * cos(t * 0.9));
  p.shine(415, 352, 39, 0.07 + 0.025 * sin(t * 0.87));
}
