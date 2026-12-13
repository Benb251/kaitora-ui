import { Bone, MathUtils, Skeleton, SkinnedMesh, Uint16BufferAttribute, Float32BufferAttribute, type MeshBasicMaterial, type PlaneGeometry } from 'three';

// Bind points on the 618 x 824 portrait, origin at top left.
const unit = 3 / 618;
const ramp = MathUtils.smoothstep;
const rad = MathUtils.degToRad;

function bindPose() {
  function joint(name: string, x: number, y: number, parent?: Bone) {
    const bone = new Bone();
    bone.name = name;
    bone.position.set((x - 309) * unit, (412 - y) * unit, 0);
    if (parent) {
      parent.worldToLocal(bone.position);
      parent.add(bone);
    }
    return bone;
  }
  const hips = joint('hips', 326, 365);
  const lumbar = joint('lumbar', 321, 304, hips);
  const chest = joint('chest', 318, 255, lumbar);
  const collar = joint('collar', 322, 211, chest);
  const head = joint('head', 324, 182);
  const hair = joint('hair', 324, 139, head);
  const upper = joint('upper', 251, 230, collar);
  const forearm = joint('forearm', 201, 315, upper);
  const grip = joint('grip', 183, 418, hips);
  const sleeve = joint('sleeve', 386, 220, collar);
  const hand = joint('hand', 425, 341, sleeve);
  const beads = joint('beads', 324, 189, collar);
  const tail = joint('tail', 201, 446, hips);
  return { hips, lumbar, chest, collar, head, hair, upper, forearm, grip, sleeve, hand, beads, tail };
}

type Pose = ReturnType<typeof bindPose>;

// Paint a continuous chain first, then blend the overlapping parts into it.
function skin(geometry: PlaneGeometry, bones: Pose, skeleton: Skeleton) {
  const p = geometry.attributes.position;
  const indices = new Uint16Array(p.count * 4);
  const weights = new Float32Array(p.count * 4);
  const paint = new Float64Array(skeleton.bones.length);
  function layer(bone: Bone, amount: number) {
    if (!amount) return;
    for (let i = 0; i < paint.length; ++i) paint[i] *= 1 - amount;
    paint[skeleton.bones.indexOf(bone)] += amount;
  }
  const order = skeleton.bones.map((_, index) => index);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / unit + 309;
    const y = 412 - p.getY(i) / unit;
    const up = (a: number, b: number) => 1 - ramp(y, a, b);
    const along = (u: number, a: number, b: number) => 1 - ramp(Math.abs(u), a, b);
    layer(bones.hips, 1);
    layer(bones.lumbar, up(282, 352));
    layer(bones.chest, up(227, 306));
    layer(bones.collar, up(189, 258));
    layer(bones.head, up(177, 214));
    layer(bones.hair, up(118, 177) * ramp(Math.abs(x - 325), 27, 81));
    const necklace = 218 - 0.018 * (x - 331) ** 2;
    layer(bones.beads, along(y - necklace, 7, 21) * along(x - 331, 37, 54));
    const left = (1 - ramp(x + 0.34 * (y - 249), 236, 281)) * ramp(y, 140, 206);
    layer(bones.upper, left * up(341, 399));
    layer(bones.forearm, left * ramp(y, 264, 338) * up(366, 404));
    // Follow the inside edge of the sleeve, clear of the knot and tassels.
    const cuff = ramp(y, 266, 391);
    const right = ramp(x, 359 + 55 * cuff, 395 + 36 * cuff) * ramp(y, 128, 188);
    layer(bones.sleeve, right * up(357, 454));
    layer(bones.hand, right * ramp(y, 309, 386) * up(442, 481));
    layer(bones.tail, ramp(y, 416, 477) * (1 - ramp(x, 140, 210)));
    const diagonal = x - 183 - (y - 418) * 0.423;
    const palm = ramp(y, 341, 391) * up(424, 450) * along(x - 184, 21, 34);
    const flare = ramp(y, 445, 490);
    const prop = along(diagonal, 12 + 12 * flare, 24 + 17 * flare);
    layer(bones.grip, Math.max(palm, prop * ramp(y, 133, 180) * up(574, 612)));
    order.sort((a, b) => paint[b] - paint[a]);
    for (let k = 0; k < 4; k++) {
      indices[i * 4 + k] = order[k];
      weights[i * 4 + k] = paint[order[k]];
    }
  }
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
}

export function rigAkihiro(geometry: PlaneGeometry, material: MeshBasicMaterial) {
  const b = bindPose();
  const skeleton = new Skeleton(Object.values(b));
  skin(geometry, b, skeleton);
  const mesh = new SkinnedMesh(geometry, material);
  mesh.normalizeSkinWeights();
  // A separate head root keeps the gaze level while the chest expands and leans.
  // The neck weights bridge the chin and collar.
  mesh.add(b.hips, b.head);
  mesh.bind(skeleton);
  const rest = {
    hips: b.hips.position.x,
    head: b.head.position.y,
    chest: b.chest.position.y,
    collar: b.collar.position.y,
    grip: b.grip.position.y,
    hand: b.hand.position.y,
  };

  function update(seconds: number) {
    // All secondary motions share the same seamless five-second period.
    const phase = (seconds % 5) * Math.PI * 2 / 5;
    const cycle = phase + 0.14 * Math.sin(phase);
    const breath = Math.sin(cycle);
    const sway = Math.sin(phase - 1.05);
    const lag = Math.sin(cycle - 0.38);
    const drift = Math.sin(phase - 1.62) + 0.22 * Math.sin(2 * phase - 1.1);
    b.hips.position.x = rest.hips + 0.35 * unit * sway;
    b.lumbar.rotation.z = rad(0.58 * sway);
    b.chest.position.y = rest.chest + unit * 1.65 * breath;
    b.chest.rotation.z = rad(0.33 * sway);
    b.chest.scale.x = 1 + 0.009 * breath;
    b.collar.position.y = rest.collar + unit * 0.92 * lag;
    b.collar.rotation.z = rad(-0.42 * sway);
    b.head.position.y = rest.head + 0.85 * unit * lag;
    b.hair.rotation.z = rad(0.62 * drift);
    b.beads.rotation.z = rad(1.25 * Math.sin(cycle - 0.7));
    b.upper.rotation.z = rad(0.32 * lag);
    b.forearm.rotation.z = rad(-0.19 * lag + 0.14 * drift);
    // Keep the hand and prop together without inheriting chest expansion.
    b.grip.position.y = rest.grip + 0.46 * unit * lag;
    b.grip.rotation.z = rad(0.11 * sway);
    b.sleeve.rotation.z = rad(-0.78 * lag);
    // The relaxed arm absorbs some shoulder lift through the elbow.
    b.hand.position.y = rest.hand - 1.08 * unit * lag;
    b.hand.rotation.z = rad(0.48 * drift);
    b.tail.rotation.z = rad(-1.19 * Math.sin(phase - 1.88));
    return phase;
  }
  return { mesh, hips: b.hips, grip: b.grip, update, dispose: () => skeleton.dispose() };
}
