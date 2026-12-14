import * as T from 'three';
import { landmarksFor } from './faceLandmarks';
import { ayameShade } from './ayamePalette';
import type { WardrobeValues } from './wardrobe';

// Both cuts share the 584 x 876 portrait registration and an eye midpoint at (344,526).
// Bend the crown around the temples and tuck the long locks behind the shoulder.
function hairSurface() {
  const geometry = new T.PlaneGeometry(1, 1, 64, 76);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = 20 + 480 * uv.getX(i) - 344;
    const y = 876 - 581 * uv.getY(i);
    const fall = T.MathUtils.smoothstep(y, 555, 714);
    const z = .032 - .000002 * Math.min(x*x, 20000) - fall * (x < -80 ? .19 : .044);
    // Let the jaw occlude the back strands while keeping the bangs in front.
    const behindJaw = T.MathUtils.smoothstep(y, 510, 552)
      * (1 - T.MathUtils.smoothstep(Math.abs(x), 60, 84));
    position.setXYZ(i, x * .0008, (526 - y) * .0008, z - .103 * behindJaw);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function prepareAyameHair(root: T.Group, original: T.Mesh[], redraw: () => void, signal: AbortSignal) {
  const head = landmarksFor('ayame');
  const material = new T.MeshBasicMaterial({ transparent: true, alphaTest: .16, side: T.DoubleSide });
  // The exported scalp ends under the original bangs. The pearl texture fills
  // that small gap with warm skin pixels. Keep them neutral in the color picker.
  const dye = new T.Color();
  material.onBeforeCompile = shader => {
    shader.uniforms.hairDye = { value: dye };
    shader.fragmentShader = 'uniform vec3 hairDye;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      vec2 p = vec2(20.0, 295.0) + vec2(480.0, 581.0) * vec2(vMapUv.x, 1.0 - vMapUv.y);
      float forehead = step(267.0, p.x) * step(p.x, 401.0) * step(422.0, p.y) * step(p.y, 497.0);
      float skin = forehead * smoothstep(-.005, .025, diffuseColor.r - diffuseColor.b);
      diffuseColor.rgb *= mix(hairDye, vec3(1.0), skin);`,
    );
  };
  const hair = new T.Mesh(hairSurface(), material);
  hair.position.copy(head.eye);
  hair.rotation.set(-.07, head.yaw - .32, 0, 'YXZ');
  hair.name = 'Ayame_Hair';
  hair.visible = false;
  root.add(hair);
  const loader = new T.TextureLoader();
  let current = '', pending = '', tint = '';
  function show(active: boolean) {
    original.forEach(mesh => { mesh.visible = !active; });
    hair.visible = active;
    dye.set(tint || '#ffffff');
  }
  return ({hairStyle, hairColor}: WardrobeValues) => {
    const shade = ayameShade(hairColor);
    // Custom picker colors use the pearl texture. Swatches use their own painted highlights.
    tint = shade < 0 ? hairColor : '';
    const key = hairStyle ? hairStyle + '-' + (shade < 0 ? 6 : shade) : '';
    if (!key || key === current) {
      pending = '';
      show(!!key);
      return;
    }
    if (pending === key) return;
    pending = key;
    loader.load('/assets/atelier/hair/ayame/' + key + '.png', texture => {
      if (signal.aborted || key !== pending) { texture.dispose(); return; }
      pending = '';
      current = key;
      texture.colorSpace = T.SRGBColorSpace;
      material.map?.dispose();
      material.map = texture;
      material.needsUpdate = true;
      show(true);
      redraw();
    }, undefined, () => {
      if (signal.aborted || key !== pending) return;
      pending = '';
      show(false);
      redraw();
    });
  };
}
