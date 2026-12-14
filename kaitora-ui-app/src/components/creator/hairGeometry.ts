import * as T from 'three';

type Point = [number, number, number];
const { sin, cos, PI, pow } = Math;


/** One indexed surface per cut. Coordinates are millimetres in the head frame.
 * Only the tips have a non-zero length morph. No GLB attributes are edited. */
export class HairBuilder {
  private readonly id: string;
  constructor(id: string) { this.id = id; }

  // Leave room for the central crest and the antler sockets in front.
  private fit(x: number, y: number, z: number) {
    if (this.id === 'akihiro' || this.id === 'yukina') {
      const crest = this.id === 'akihiro';
      const center = 1 - T.MathUtils.smoothstep(Math.abs(x), crest ? 43 : 48, 78);
      const low = 1 - T.MathUtils.smoothstep(y, crest ? 86 : 59, 121);
      const limit = crest ? 9 : -4;
      z -= center * low * Math.max(0, z - limit) * .96;
    }
    this.positions.push(x, y, z);
  }

  private positions: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private lengths: number[] = [];

  private ring(start: number, sides: number) {
    for (let j = 0; j < sides; j++) {
      const a = start + j, b = start + (j + 1) % sides;
      this.indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }

  // The cap follows a curved hairline. Its lower edge sits behind the ears.
  cap(width: number, height: number, depth: number) {
    const sides = 64;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, base = this.positions.length / 3;
      for (let j = 0; j < sides; j++) {
        const a = -j * PI * 2 / sides;
        const phi = .005 + t * (1.93 - .84 * cos(a) + .035 * cos(4 * a));
        const radius = sin(phi) * (1 + .012 * sin(16 * a + t));
        this.fit(width * radius * sin(a), 7 + height * cos(phi), -74 + depth * radius * cos(a));
        const shade = .28 + .12 * sin(16 * a + t) + .15 * (1 - t);
        this.colors.push(shade * .82, shade * .88, shade);
        this.lengths.push(0, 0, 0);
      }
      if (i) this.ring(base - sides, sides);
    }
  }

  // Parallel transport keeps a ribbon's broad face continuous through bends.
  lock(path: Point[], width: number, depth: number, normal: Point, tone = 1, end: Point = [0,0,0]) {
    const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)));
    const steps = (path.length - 1) * 6, sides = 24;
    const face = new T.Vector3(...normal).normalize();
    const prev = curve.getTangent(0), rotation = new T.Quaternion();
    const axis = new T.Vector3(), pos = new T.Vector3(), tangent = new T.Vector3(), across = new T.Vector3();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, base = this.positions.length / 3;
      curve.getPoint(t, pos); curve.getTangent(t, tangent);
      face.applyQuaternion(rotation.setFromUnitVectors(prev, tangent));
      across.crossVectors(face, tangent).normalize();
      face.crossVectors(tangent, across).normalize(); prev.copy(tangent);
      const taper = .008 + pow(1 - t, .76) * (.78 + .92 * sin(t * 2.86));
      const lengthWeight = T.MathUtils.smoothstep(t, .26, 1);
      for (let j = 0; j < sides; j++) {
        const a = j * 2 * PI / sides;
        const ridge = .95 + .04 * cos(6*a + .65*t);
        axis.copy(pos).addScaledVector(across, width * cos(a) * taper)
          .addScaledVector(face, depth * sin(a) * ridge * taper);
        this.fit(axis.x, axis.y, axis.z);
        // Low lights in the creases and a narrow silk highlight along the ridge.
        const sheen = pow(Math.max(0, cos(a - 1.23 + .14 * sin(t * 5))), 32);
        const shade = tone * (.65 + .32*sin(a) + .135*cos(6*a+.65*t) + .48*sheen + .04*cos(11*a+t))
          * (.49 + .52 * sin(PI * t) + .18 * t);
        this.colors.push(shade * (.76 + .24 * shade), shade * (.87 + .13 * shade), shade * 1.04);
        this.lengths.push(end[0]*lengthWeight, end[1]*lengthWeight, end[2]*lengthWeight);
      }
      if (i) this.ring(base - sides, sides);
    }
  }

  build() {
    const geometry = new T.BufferGeometry();
    geometry.setIndex(this.indices);
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.morphTargetsRelative = true;
    geometry.morphAttributes.position = [new T.Float32BufferAttribute(this.lengths, 3)];
    geometry.computeVertexNormals();
    return geometry;
  }
}
