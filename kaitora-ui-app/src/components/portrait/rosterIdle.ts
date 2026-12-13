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
}

const poses: Record<string, Pose> = {
  ayame: { chin: [304, 240], chest: [296, 287], waist: [277, 338], left: [201, 261], right: [392, 390], lift: 1.85 },
  yukina: { chin: [289, 249], chest: [283, 306], waist: [274, 382], left: [224, 273], right: [352, 270], lift: 2.25 },
  jorogumo: { chin: [309, 335], chest: [309, 374], waist: [309, 416], left: [264, 380], right: [348, 362], lift: 1.55 },
};

function joint(name: string, [x, y]: Point) {
  const bone = new Bone();
  bone.name = name;
  bone.position.set((x - 309) * unit, (412 - y) * unit, 0);
  return bone;
}

// Independent roots prevent chest scaling from reaching the eyes or extremities.
const HIP = 0, CHEST = 1, HEAD = 2, LEFT = 3, RIGHT = 4;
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
      // The two wings are folded in opposite directions. The diagonal in front stays still.
      arm = left
        ? (1 - smooth(x, 190, 257)) * (1 - smooth(y, 337, 392))
        : smooth(x, 340, 420) * smooth(y, 300, 387);
      pin = Math.max(band(x + 0.82 * (y - 410) - 402, 10, 22), smooth(x, 398, 419) * (1 - smooth(y, 385, 424)));
    } else if (id === 'yukina') {
      // Keep antlers rigid and let the raised arm move independently of the jaw.
      head = (1 - smooth(y, 178, 208) * smooth(Math.abs(x - cx), 40, 63)) * (1 - smooth(y, cy + 3, cy + 34));
      arm = left ? (1 - smooth(x, 194, 253)) * smooth(y, 187, 211) : smooth(x, 314, 367) * smooth(y, 228, 262);
      if (!left) arm *= 1 - smooth(y, 354, 468);
      pin = smooth(x, 384, 424) * smooth(y, 136, 170);
    } else {
      // Fade into the fixed spider body behind the extended sleeves.
      arm = left ? (1 - smooth(x, 219, 278)) * smooth(y, 375, 403) : smooth(x, 335, 393) * smooth(y + (x - 390) * 0.45, 327, 351);
      arm *= 1 - smooth(y, 408, 465);
      pin = 1 - smooth(x, 196, 229);
    }
    const free = 1 - pin;
    const h = head * free;
    const a = arm * (free - h);
    const c = torso * (free - h - a);
    const j = 4 * i;
    indices[j] = HIP;
    indices[j + 1] = CHEST;
    indices[j + 2] = HEAD;
    indices[j + 3] = left ? LEFT : RIGHT;
    weights[j] = 1 - h - a - c;
    weights[j + 1] = c;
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
  const anchor = id === 'ayame' ? hips : id === 'yukina' ? left : right;
  const sleeve = sleeveJoints(id, anchor);
  const skeleton = new Skeleton([hips, chest, head, left, right, sleeve.fold, sleeve.edge]);
  skin(geometry, id, pose);
  const mesh = new SkinnedMesh(geometry, material);
  mesh.add(hips, chest, head, left, right);
  mesh.bind(skeleton);
  const cloth = cutSleeve(id, mesh, anchor);
  const rest = skeleton.bones.map(b => b.position.y);

  function update(seconds: number) {
    const phase = (seconds % 5) * Math.PI * 2 / 5;
    const cycle = phase + 0.14 * Math.sin(phase);
    const breath = Math.sin(cycle);
    const lag = Math.sin(cycle - 0.38);
    const follow = Math.sin(cycle - 0.78);
    chest.position.y = rest[CHEST] + pose.lift * unit * breath;
    chest.scale.x = 1 + 0.009 * breath;
    head.position.y = rest[HEAD] + 0.85 * unit * lag;
    left.position.y = rest[LEFT] + 0.6 * pose.lift * unit * lag;
    right.position.y = rest[RIGHT] + 0.6 * pose.lift * unit * lag;
    if (id === 'ayame') {
      left.rotation.z = -0.024 * follow;
      right.rotation.z = 0.019 * follow;
    } else {
      left.rotation.z = -0.006 * follow;
      right.rotation.z = 0.005 * follow;
    }
    sleeve.update(phase);
    return phase;
  }
  function dispose() {
    cloth.dispose();
    skeleton.dispose();
  }
  return { mesh, update, dispose };
}
