import { Bone, BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Mesh, ShaderMaterial, Vector3 } from 'three';
import vertexShader from './rosterLight.vert?raw';
import fragmentShader from './rosterLight.frag?raw';
import type { rigRoster } from './rosterIdle';

// All strokes and sparks on one joint share a draw call. Draw in the 618 x 824 bind pose.
type Point = [number, number, number?];
type Anchors = ReturnType<typeof rigRoster>['anchors'];
export const Shape = { trace: 0, spiral: 1, thread: 2, glint: 3, jewel: 4, feather: 5, leaf: 6, dew: 7, webCore: 8 } as const;

class LightBatch {
  private positions: number[] = [];
  private uv: number[] = [];
  private style: number[] = [];
  private indices: number[] = [];
  constructor(readonly joint: Bone) {}

  private vertex(x: number, y: number, z: number, u: number, v: number, kind: number, power: number, seed: number) {
    const origin = this.joint.position;
    this.positions.push((x - 309) / 206 - origin.x, (412 - y) / 206 - origin.y, .32 + z / 206);
    this.uv.push(u, v);
    this.style.push(kind, power, seed);
  }

  private connect() {
    const i = this.positions.length / 3 - 4;
    this.indices.push(i, i+1, i+2, i+1, i+3, i+2);
  }

  stroke(points: Point[], width: number, power: number, seed = 0, kind: number = Shape.trace) {
    const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
    const steps = Math.max(8, Math.ceil(curve.getLength() / 4));
    for (let i = 0; i <= steps; ++i) {
      const u = i / steps;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      for (const side of [-1, 1]) {
        this.vertex(p.x - side*t.y*width, p.y + side*t.x*width, p.z, u, side, kind, power, seed);
      }
      if (i) this.connect();
    }
  }

  spark(kind: number, x: number, y: number, radius: number, power = 1, seed = 0) {
    for (const u of [-1, 1]) {
      for (const v of [-1, 1]) this.vertex(x + u*radius, y + v*radius, 8, u, v, kind, power, seed);
    }
    this.connect();
  }

  get empty() { return !this.indices.length; }

  mount(material: ShaderMaterial) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('style', new Float32BufferAttribute(this.style, 3));
    g.setIndex(this.indices);
    const mesh = new Mesh(g, material);
    mesh.name = this.joint.name + '-light';
    mesh.renderOrder = 3;
    this.joint.add(mesh);
    return () => { mesh.removeFromParent(); g.dispose(); };
  }
}

export type Lights = Record<keyof Anchors, LightBatch>;
export function attachLights(anchors: Anchors, paint: (lights: Lights) => void, tint: number[], core: number[]) {
  const layers = {
    focus: new LightBatch(anchors.focus), head: new LightBatch(anchors.head),
    left: new LightBatch(anchors.left), right: new LightBatch(anchors.right),
  };
  paint(layers);
  const phase = { value: 0 }, energy = { value: 0 };
  const opening = { value: 0 };
  const material = new ShaderMaterial({
    uniforms: { phase, energy, opening, tint: { value: tint }, core: { value: core } },
    vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false,
  });
  const cleanups = Object.values(layers).filter(layer => !layer.empty).map(layer => layer.mount(material));
  return {
    update(value: number, seconds: number) {
      phase.value = value;
      const progress = Math.min(1, Math.max(0, (seconds - .15) / .69));
      opening.value = 1 - (1 - progress) ** 3;
      // The first pulse coincides with the end of the character entrance.
      const wave = .5 + .5 * Math.cos(value - .81);
      energy.value = .46 * wave ** 7 + .54 * Math.exp(-(((seconds - .73) / .34) ** 2));
    },
    dispose() {
      cleanups.forEach(remove => remove());
      material.dispose();
    },
  };
}
