import type { Pen, Point } from './dragonScene';

const { sin, cos, PI } = Math;
const fract = (v: number) => v - Math.floor(v);
const random = (v: number) => fract(sin(v * 71.97 + 28.4) * 43758.54);
const web: [Point, Point, Point][] = [
  [[188, 78], [227, 117], [279, 123]],
  [[279, 123], [314, 105], [345, 48]],
  [[174, 127], [151, 204], [79, 237]],
  [[104, 224], [121, 224], [131, 235]],
  [[368, 145], [402, 179], [447, 104]],
  [[393, 168], [415, 175], [440, 153]],
  [[82, 247], [120, 331], [155, 326]],
  [[355, 286], [369, 339], [421, 370]],
];

/** Eight silk traces, two lower eddies, and 68 glow sprites. */
export function drawSpider(p: Pen, t: number) {
  // These anchors are shared with the preserved SpiderLight silk underlay.
  web.forEach(([a, b, c], index) => {
    const trace = (u: number): Point => {
      const v = 1 - u;
      const sway = sin(PI * u) * sin(t * 0.76 + index * 1.41) * 0.8;
      return [v * v * a[0] + 2 * v * u * b[0] + u * u * c[0] + sway,
        v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]];
    };
    const pulse = 0.5 + 0.5 * sin(t * 1.65 - index * 0.72);
    p.thread(trace, 4.1 + 0.3 * pulse, 0.86 + 0.28 * pulse, 61 + index);
    for (let i = 0; i < 5; i++) {
      const u = fract(i / 5 + index * 0.13 + t * (0.08 + index * 0.004));
      const [x, y] = trace(u);
      p.shine(x, y, 4.5 + 5 * random(index * 7 + i), sin(PI * u) * (0.32 + pulse * 0.24), i === 0);
    }
  });
  for (const side of [-1, 1]) {
    const path = (u: number): Point => {
      const a = u * PI * 1.12 - 0.3;
      return [249 + side * (153 + 70 * sin(a)),
        261 + u * 137 + 8 * cos(a) + 5 * sin(t * 0.69 + u * 4 + side)];
    };
    p.band(path, 30, 0.61 + 0.04 * sin(t + side), 80 + side);
    for (let i = 0; i < 11; i++) {
      const seed = i + (side + 1) * 17;
      const u = fract(random(seed) + t * (0.035 + random(seed + 23) * 0.034));
      const [x, y] = path(u);
      p.shine(x + 8 * sin(t + seed), y + 5 * cos(t * 0.8 + seed),
        4 + random(seed + 9) * 7, sin(PI * u) * (0.12 + 0.18 * random(seed + 1)));
    }
    p.shine(249 + side * 156, 350, 37, 0.09 + 0.025 * sin(t * 0.8 + side));
  }
  const breath = 0.5 + 0.5 * sin(t * 1.9);
  for (const [x, y] of [[222, 255], [248, 256]]) {
    p.shine(x, y, 37, 0.47 + breath * 0.17);
    p.shine(x, y, 5.5, 0.69 + breath * 0.27);
  }
}
