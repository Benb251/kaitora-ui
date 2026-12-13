import { Bone, Float32BufferAttribute, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Skeleton, SkinnedMesh, Uint16BufferAttribute } from 'three';

// The two cutouts share the same crop in the 1752 x 2336 source image.
const unit = 3 / 618;
const pixel = 3 / 1752;
function panelGeometry() {
  return new PlaneGeometry(328 * pixel, 522 * pixel, 18, 38).translate(
    (658 + 164) * pixel - 326 * unit, 365 * unit - (975 + 261) * pixel, 0,
  );
}

export function attachHem(hips: Bone, cloth: MeshBasicMaterial, trim: MeshBasicMaterial) {
  const geometry = panelGeometry();
  const mesh = new SkinnedMesh(geometry, cloth);
  const cord = new Mesh(panelGeometry(), trim);
  mesh.name = 'akihiro-front-panel';
  cord.name = 'akihiro-waist-cord';
  mesh.renderOrder = 1;
  cord.renderOrder = 2;
  const pin = new Bone(), fold = new Bone(), edge = new Bone();
  pin.name = 'sash';
  fold.name = 'upperFold';
  edge.name = 'lowerFold';
  pin.position.set(-27 * unit, 0, 0);
  fold.position.set(-3 * unit, -23 * unit, 0);
  edge.position.set(-10 * unit, -58 * unit, 0);
  mesh.add(pin);
  pin.add(fold);
  fold.add(edge);
  const indices = [], weights = [];
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = 365 - pos.getY(i) / unit;
    // Keep the entire V-shaped seam rigid. Interpolate only near the joints.
    const a = MathUtils.smoothstep(y, 382, 403);
    const b = MathUtils.smoothstep(y, 424, 467);
    indices.push(0, 1, 2, 0);
    weights.push(1 - a, a - b, b, 0);
  }
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
  const skeleton = new Skeleton([pin, fold, edge]);
  mesh.bind(skeleton);
  hips.add(mesh, cord);

  function update(phase: number) {
    // A short follow-through from the fold to the weighted hem, no scaling.
    fold.rotation.z = MathUtils.degToRad(1.3 * Math.sin(phase - 1.31));
    edge.rotation.z = MathUtils.degToRad(1.15 * Math.sin(phase - 1.76) + 0.32 * Math.sin(2 * phase - 2.49));
    edge.rotation.x = MathUtils.degToRad(4.3 + 3.65 * Math.sin(phase - 1.99));
  }
  function dispose() {
    skeleton.dispose();
    geometry.dispose();
    cord.geometry.dispose();
  }
  return { mesh, cord, update, dispose };
}
