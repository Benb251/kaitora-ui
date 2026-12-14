import { Bone, BufferGeometry, MathUtils, SkinnedMesh, type MeshBasicMaterial, type PlaneGeometry } from 'three';

// The free sleeve ends are surrounded by transparency on three sides.
// Split on existing triangle edges so the pinned row shares exact UVs with the body.
const unit = 1 / 206;
type Panel = {
  pivot: [number, number];
  tip: [number, number];
  contains: (x: number, y: number) => boolean;
  distance: (x: number, y: number) => number;
  length: number;
  swing: number;
};
const panels: Record<string, Panel> = {
  ayame: {
    pivot: [158, 405], tip: [114, 471], length: 120, swing: 0.85,
    contains: (x, y) => y > 402 && y < 550 && x < 215 - (y - 406) * 0.27,
    distance: (_, y) => y - 405,
  },
  yukina: {
    pivot: [157, 356], tip: [157, 410], length: 100, swing: 0.95,
    contains: (x, y) => y > 354 && y < 469 && x < 198,
    distance: (_, y) => y - 356,
  },
  jorogumo: {
    pivot: [465, 372], tip: [497, 395], length: 76, swing: -1.05,
    contains: (x, y) => y > 334 && y < 429 && x > 472 + Math.max(y - 393, 0) * 0.44,
    distance: (x, y) => x - 467 + 0.45 * (y - 370),
  },
};

export function sleeveJoints(id: string, parent: Bone) {
  const { pivot: [x, y], tip: [u, v], swing } = panels[id];
  const fold = new Bone(), edge = new Bone();
  fold.name = 'sleeve-fold';
  edge.name = 'sleeve-edge';
  fold.position.set((x - 309) * unit, (412 - y) * unit, 0).sub(parent.position);
  edge.position.set((u - x) * unit, (y - v) * unit, 0);
  parent.add(fold);
  fold.add(edge);
  function update(phase: number) {
    fold.rotation.z = MathUtils.degToRad(swing * Math.sin(phase - 1.25));
    edge.rotation.z = MathUtils.degToRad(swing * 0.78 * Math.sin(phase - 1.83));
  }
  return { fold, edge, update };
}

export function cutSleeve(id: string, body: SkinnedMesh<PlaneGeometry, MeshBasicMaterial>, parent: Bone) {
  const spec = panels[id];
  const { geometry, skeleton } = body;
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const source = geometry.index!;
  const garment: number[] = [], rest: number[] = [];
  const inside = new Uint8Array(position.count);
  const px = (i: number) => 309 + position.getX(i) / unit;
  const py = (i: number) => 412 - position.getY(i) / unit;
  for (let i = 0; i < position.count; ++i) inside[i] = Number(spec.contains(px(i), py(i)));
  for (let i = 0; i < source.count; i += 3) {
    const a = source.getX(i), b = source.getX(i + 1), c = source.getX(i + 2);
    const target = inside[a] && inside[b] && inside[c] ? garment : rest;
    target.push(a, b, c);
  }
  geometry.setIndex(rest);
  const piece = new BufferGeometry();
  for (const [key, value] of Object.entries(geometry.attributes)) piece.setAttribute(key, value);
  piece.setIndex(garment);
  const sleeve = new SkinnedMesh(piece, body.material);
  sleeve.name = id + '-sleeve';
  sleeve.bind(skeleton, body.bindMatrix);
  body.add(sleeve);

  // Vertices also used by the body keep their exact original bone weights.
  for (const i of rest) inside[i] = 0;
  const anchor = skeleton.bones.indexOf(parent);
  const upper = skeleton.bones.length - 2;
  for (let i = 0; i < inside.length; ++i) {
    if (!inside[i]) continue;
    const u = spec.distance(px(i), py(i)) / spec.length;
    const a = MathUtils.smoothstep(u, 0.06, 0.34);
    const b = MathUtils.smoothstep(u, 0.49, 0.76);
    if (!a) continue;
    skinIndex.setXYZW(i, anchor, upper, upper + 1, 0);
    skinWeight.setXYZW(i, 1 - a, a - b, b, 0);
  }
  return piece;
}
