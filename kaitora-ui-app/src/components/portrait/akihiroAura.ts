import { MathUtils, Vector4, type MeshBasicMaterial, Mesh, PlaneGeometry, ShaderMaterial, type Bone } from 'three';
import fragmentShader from './akihiroAura.frag?raw';
import reflection from './akihiroReflection.frag?raw';

// Shared by the skinned body, the moving cloth and the light below the hand.
function illuminate(layer: MeshBasicMaterial, beat: Vector4, cloth = false) {
  layer.customProgramCacheKey = () => cloth ? 'storm-hem' : 'storm-body';
  layer.onBeforeCompile = shader => {
    shader.uniforms.stormBeat = { value: beat };
    const define = cloth ? '#define ON_HEM\n' : '';
    shader.fragmentShader = define + reflection + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight += stormReflection(vMapUv, diffuseColor.rgb);\n#include <opaque_fragment>',
    );
  };
}

// The first sweep follows the entrance. Later sweeps repeat at lower intensity.
function advanceStorm(beat: Vector4, seconds: number) {
  const t = seconds % 5;
  const peak = seconds < 5 ? 1 : .68;
  const bell = (center: number, width: number) => Math.exp(-(((t - center) / width) ** 2));
  const strike = peak * (bell(.67, .105) + .28 * bell(.84, .068));
  const returnLight = .42 * bell(.49, .074) + .93 * bell(.70, .16);
  const charge = MathUtils.smoothstep(t, .08, .21) * (1 - MathUtils.smoothstep(t, .72, .87));
  // Move down the arm to the knuckles, then accelerate along the shaft.
  const front = 423 + (t - .47) * (t < .47 ? 720 : 1000);
  beat.set(front, peak * charge, peak * returnLight, strike);
}

// Coordinates in the 618 x 824 portrait. Limit fragment work to the area below the grip.
export function attachAura(grip: Bone, effect: 'storm' | 'fire', body: MeshBasicMaterial, hem: MeshBasicMaterial) {
  const phase = { value: 0 };
  const beat = new Vector4(0, 0, 0, 0);
  if (effect === 'storm') {
    illuminate(body, beat);
    illuminate(hem, beat, true);
  }
  const material = new ShaderMaterial({
    uniforms: { phase, stormBeat: { value: beat } },
    defines: effect === 'fire' ? { FIRE: 1 } : {},
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 point;
       void main() {
         point = vec2(108.0, 394.0) + vec2(uv.x, 1.0 - uv.y) * vec2(354.0, 394.0);
         gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
       }`,
    fragmentShader,
  });
  const geometry = new PlaneGeometry(354 / 206, 394 / 206);
  const aura = new Mesh(geometry, material);
  aura.name = 'Akihiro aura';
  aura.position.set((285 - 183) / 206, (418 - 591) / 206, 0.32);
  aura.renderOrder = 3;
  grip.add(aura);
  return {
    update(value: number, seconds: number) {
      phase.value = value;
      if (effect === 'storm') advanceStorm(beat, seconds);
    },
    dispose() {
      grip.remove(aura);
      geometry.dispose();
      material.dispose();
    },
  };
}
