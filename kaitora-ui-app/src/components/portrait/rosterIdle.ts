import { cutSleeve, sleeveJoints } from './rosterSleeve';
import { Bone, Float32BufferAttribute, MathUtils, Skeleton, SkinnedMesh, Uint16BufferAttribute, type MeshBasicMaterial, type PlaneGeometry } from 'three';

// Joint coordinates in the same 618 x 824 image space as the Akihiro rig.
const unit = 1 / 206;
const smooth = MathUtils.smoothstep;
type Point = [number, number];
interface Pose {
  chin: Point;
  chest: Point;
  waist: Point;
  left: Point;
  right: Point;
  lift: number;
  period: number;
  shoulder: number;
  swing: number;
}

const poses: Record<string, Pose> = {
  ayame: { chin: [304, 240], chest: [296, 287], waist: [277, 338], left: [201, 261], right: [392, 390], lift: 1.35, period: 5.8, shoulder: 0.09, swing: 1.32 },
  yukina: { chin: [289, 249], chest: [283, 306], waist: [274, 382], left: [224, 273], right: [352, 270], lift: 1.6, period: 6.2, shoulder: -0.12, swing: 0.95 },
  jorogumo: { chin: [309, 335], chest: [309, 374], waist: [309, 416], left: [264, 380], right: [348, 362], lift: 0.95, period: 6.8, shoulder: 0.08, swing: 1.06 },
};

function joint(name: string, [x, y]: Point) {
  const bone = new Bone();
  bone.name = name;
  bone.position.set((x - 309) * unit, (412 - y) * unit, 0);
  return bone;
}

// Independent roots keep the gaze level and the grip independent of breathing.
const HIP = 0, CHEST = 1, HEAD = 2, LEFT = 3, RIGHT = 4, GRIP = 5;
function skin(geometry: PlaneGeometry, id: string, pose: Pose) {
  const { chin: [cx, cy], waist: [, belt], chest: [tx, ty] } = pose;
  const p = geometry.attributes.position;
  const indices = new Uint16Array(p.count * 4);
  const weights = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; ++i) {
    const x = 309 + p.getX(i) / unit;
    const y = 412 - p.getY(i) / unit;
    const left = x < cx;
    const band = (d: number, a: number, b: number) => 1 - smooth(Math.abs(d), a, b);
    let arm = 0, pin = 0;
    let head = band(x - cx, 35, 63) * (1 - smooth(y, cy + 3, cy + 30));
    const torso = band(x - tx, 54, 101) * (1 - smooth(y, ty, belt)) * smooth(y, cy - 29, cy + 15);
    if (id === 'ayame') {
      head = band(x - cx, 66, 84) * (1 - smooth(y, cy + 3, cy + 27));
      // Both wings retain their rest proportions; the diagonal staff stays rigid.
      arm = left
        ? (1 - smooth(x, 190, 257)) * (1 - smooth(y, 337, 392))
        : smooth(x, 340, 420) * smooth(y, 300, 387) * (1 - smooth(y, 586, 619));
      pin = Math.max(band(x + 0.82 * (y - 410) - 402, 13, 26), smooth(x, 398, 419) * (1 - smooth(y, 385, 424)));
    } else if (id === 'yukina') {
      // Keep antlers rigid and let the raised arm move independently of the jaw.
      head = (1 - smooth(y, 178, 208) * smooth(Math.abs(x - cx), 40, 63)) * (1 - smooth(y, cy + 3, cy + 34));
      arm = left ? (1 - smooth(x, 194, 253)) * smooth(y, 187, 211) : smooth(x, 314, 367) * smooth(y, 228, 262);
      if (!left) arm *= 1 - smooth(y, 354, 468);
      // Include the top bow limb and wrist in the same rigid region as the string.
      const bow = smooth(x, 397, 429) * smooth(y, 149, 165) * (1 - smooth(y, 516, 552));
      // The lower limb crosses in front of a hind leg. Release the mask below it.
      const lower = band(y + .68 * (x - 410) - 580, 20, 33) * smooth(x, 370, 388);
      pin = Math.max(bow, lower);
    } else {
      // Fade into the fixed spider body behind the extended sleeves.
      arm = left ? (1 - smooth(x, 219, 278)) * smooth(y, 375, 403) : smooth(x, 335, 393) * smooth(y + (x - 390) * 0.55, 304, 327);
      arm *= 1 - smooth(y, 408, 465);
      // Restrict the lower part of the staff to the narrow shaft between the legs.
      const shaft = band(x - (174 + .079 * (y - 400)), 10, 21);
      const crown = (1 - smooth(x, 226, 252)) * (1 - smooth(y, 220, 256));
      const hand = (1 - smooth(x, 196, 229)) * (1 - smooth(y, 409, 427));
      pin = Math.max(crown, hand, shaft);
    }
    const free = 1 - pin;
    const h = head * free;
    const a = arm * (free - h);
    const c = torso * (free - h - a);
    const j = 4 * i;
    // Prop masks are outside the chest. Reuse the torso slot to keep four influences.
    indices[j] = HIP;
    indices[j + 1] = pin > 0 ? GRIP : CHEST;
    indices[j + 2] = HEAD;
    indices[j + 3] = left ? LEFT : RIGHT;
    weights[j] = 1 - h - a - (pin > 0 ? pin : c);
    weights[j + 1] = pin > 0 ? pin : c;
    weights[j + 2] = h;
    weights[j + 3] = a;
  }
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
}

export function rigRoster(id: string, geometry: PlaneGeometry, material: MeshBasicMaterial) {
  const pose = poses[id];
  const hips = joint('hips', pose.waist);
  const chest = joint('chest', pose.chest);
  const head = joint('head', pose.chin);
  const left = joint('left', pose.left);
  const right = joint('right', pose.right);
  const focus = joint('grip', id === 'ayame' ? [256, 595] : id === 'yukina' ? [480, 398] : [175, 402]);
  const anchor = id === 'ayame' ? hips : id === 'yukina' ? left : right;
  const sleeve = sleeveJoints(id, anchor);
  const skeleton = new Skeleton([hips, chest, head, left, right, focus, sleeve.fold, sleeve.edge]);
  skin(geometry, id, pose);
  const mesh = new SkinnedMesh(geometry, material);
  mesh.add(hips, chest, head, left, right, focus);
  mesh.bind(skeleton);
  const cloth = cutSleeve(id, mesh, anchor);
  const rest = skeleton.bones.map(b => b.position.y);
  const anchors = { focus, head, left, right };

  function update(seconds: number) {
    const elapsed = Math.max(0, seconds);
    const phase = (elapsed % pose.period) * Math.PI * 2 / pose.period;
    const cycle = phase + 0.12 * Math.sin(phase);
    const breath = Math.sin(cycle);
    const lag = Math.sin(cycle - 0.38);
    const follow = Math.sin(cycle - 0.78);
    // A critically damped arrival gently releases the shoulders once per mount.
    // It starts at rest, settles in two seconds and never pumps the waist.
    const settle = elapsed * Math.exp(-3.4 * elapsed) * 5;
    chest.position.y = rest[CHEST] + unit * (pose.lift * breath + 0.65 * settle);
    chest.rotation.z = MathUtils.degToRad(pose.shoulder * follow);
    head.position.y = rest[HEAD] + unit * (0.42 * pose.lift * lag + 0.25 * settle);
    left.position.y = rest[LEFT] + unit * (0.42 * pose.lift * lag + 0.3 * settle);
    right.position.y = rest[RIGHT] + unit * (0.3 * pose.lift * lag + 0.2 * settle);
    const reach = id === 'yukina' ? -0.43 : id === 'ayame' ? 0.21 : 0.31;
    focus.rotation.z = MathUtils.degToRad(reach * (follow + 1.65 * settle));
    if (id === 'ayame') {
      // Shoulder rotation carries the feather fan as one shape; no wing scaling.
      left.rotation.z = MathUtils.degToRad(-pose.swing * follow - 1.36 * settle);
      right.rotation.z = MathUtils.degToRad(0.59 * follow);
    } else if (id === 'yukina') {
      left.rotation.z = MathUtils.degToRad(-pose.swing * follow - 1.05 * settle);
      right.rotation.z = MathUtils.degToRad(0.07 * lag);
    } else {
      // A small wrist presentation; the spider abdomen and legs remain planted.
      left.rotation.z = MathUtils.degToRad(-0.06 * lag);
      right.rotation.z = MathUtils.degToRad(pose.swing * follow + 1.18 * settle);
    }
    sleeve.update(phase);
    return phase;
  }
  function dispose() {
    cloth.dispose();
    skeleton.dispose();
  }
  return { mesh, anchors, update, dispose };
}
