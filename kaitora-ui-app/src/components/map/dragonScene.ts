// Design pixels relative to the existing card art or island pin.
export type Point = [number, number];
export type Pen = {
  leaf:(x:number,y:number,r:number,power:number,angle:number)=>void;
  thread:(trace:(u:number)=>Point,width:number,energy:number,seed:number)=>void;
  shine: (x: number, y: number, r: number, power: number, star?: boolean) => void;
  band: (
    trace: (u: number) => Point,
    width: number,
    energy: number,
    seed: number,
    behind?: boolean,
    ring?: boolean,
  ) => void;
};
const tau = 2 * Math.PI;
const { sin, cos, pow } = Math;
const fract = (n: number) => n - Math.floor(n);
const rand = (i: number) => fract(sin(i * 78.233 + 39.37) * 43758.54);

// Short trails travel with the dust so it follows the same depth and curvature.
function wind(
  p: Pen,
  path: (u: number) => Point,
  t: number,
  seed: number,
  width: number,
  power: number,
  behind = false,
) {
  p.band(path, width, power, seed, behind);
  for (let i = 0; i < 26; i++) {
    const k = i + seed * 43;
    const u = fract(rand(k) + t * (0.105 + 0.17 * rand(k + 41)));
    const [x, y] = path(u);
    const drift = (rand(k + 5) - 0.5) * width * 2.6;
    const alpha = sin(Math.PI * u) * (0.54 + 0.45 * sin(t * 4 + 2 * k)) * power;
    p.shine(
      x + drift * cos(k + t),
      y + drift * sin(k + t),
      4 + rand(k + 8) * 11,
      alpha * 1.65,
      i % 9 === 0,
    );
  }
}

function cards(p: Pen, t: number) {
  for (const side of [-1, 1]) {
    for (const row of [0, 1]) {
      const k = 2 * row + side * 0.47;
      const path = (u: number): Point => {
        const a = u * Math.PI;
        const edge = side > 0 && row === 1 ? 135 : 96;
        const r = 131 + sin(a) * (104 + 10 * sin(t * 1.8 + k + a * 2)) + (u - 0.5) * (edge - 67) * 1.3;
        const y = 408 + row * 306 - u * 245 + side * 11 + 15 * sin(t * 1.44 + a + k) + 24 * cos(a);
        return [
          276 + side * r - (row === 1 && side > 0 ? 132 * (1 - u) ** 4 : 0),
          y + side * row * (1 - u) * 32,
        ];
      };
      wind(p, path, t, 3 + k, 34, 1.15);
    }
    p.shine(276 + side * 258, 37, 22, 0.35 + 0.5 * pow(0.5 + 0.5 * sin(t * 2.6 + side), 6), true);
  }
  p.shine(276, 145, 75, 0.27 + 0.16 * sin(2 * t));
  p.shine(276, 145, 18, 0.5 + 0.5 * sin(2 * t), true);
}

function island(p: Pen, t: number) {
  const arch =
    (r: number, lift: number) =>
    (u: number): Point => {
      const a = (u - 0.5) * Math.PI * 1.32;
      return [251 + sin(a) * r, lift - cos(a) * r];
    };
  p.band(arch(182, 152), 15, 0.98, 0, true, true);
  p.band(arch(164, 152), 7, 0.74, 2, true, true);
  p.band(arch(124, 128), 9, 0.69, 3, true, true);
  for (let i = 0; i < 21; i++) {
    const u = fract(i / 21 + t * 0.041);
    const [x, y] = arch(173, 152)(u);
    p.shine(x, y, rand(i) * 9 + 4, pow(0.5 + 0.5 * sin(t * 3 + i), 2) * sin(Math.PI * u), true);
  }
  // Each arc curls out from behind a watchtower and over the front ledge.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const phase = t * 1.22 + side * 1.3 + i * 1.14;
      const path = (u: number): Point => {
        const a = u * 3.34 - 0.18;
        const r = 150 + sin(a) * (99 + i * 14 + sin(phase) * 7) - 81 * u * u;
        return [251 + side * r, 200 + u * 167 + sin(phase + 3 * u) * 12 + side * 9 - i * 36];
      };
      wind(p, path, t, 10 + side + i * 4, i ? 20 : 32, i ? 0.45 : 0.88, true);
    }
    wind(
      p,
      (u) => [
        251 + side * (164 + 69 * sin(u * 3.2) + sin(t + u * 6) * 6),
        524 - u * 122 - 9 * sin(u * 5 + t),
      ],
      t,
      6 + side,
      17,
      0.48,
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const blink = pow(0.5 + 0.5 * cos(t * 2.4 + i * 1.25), 4);
      p.shine(251 + s * (47 + i * 2), 50 + i * 38, 24, 0.08 + 0.54 * blink, true);
    }
  }
  p.shine(251, 301, 118, 0.19 + 0.075 * sin(t * 1.6));
  p.shine(251, 350, 99, 0.18 + 0.09 * cos(t * 2));
}
export function drawDragon(p: Pen, world: boolean, t: number) {
  if (world) island(p, t);
  else cards(p, t);
}
