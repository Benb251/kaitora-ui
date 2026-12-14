import { attachRosterAura } from './rosterAura';
import { attachAura } from './akihiroAura';
import { rigRoster } from './rosterIdle';
import { attachHem } from './akihiroHem';
import { MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, WebGLRenderer } from 'three';
import { rigAkihiro } from './akihiroIdle';

// Depth samples run from the top left, in PlaneGeometry vertex order.
const columns = 128;
const rows = 172;

function buildRelief(depth: Uint8Array) {
  const geometry = new PlaneGeometry(3, 4, columns, rows);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, (depth[i] / 255 - 0.5) * 0.42);
  }
  return geometry;
}

export function startPortrait(canvas: HTMLCanvasElement, layers: HTMLImageElement[], id: string, depth: Uint8Array) {
  if (depth.length !== (columns + 1) * (rows + 1)) return;
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.5, 1.5, 2, -2, 0.1, 10);
  camera.position.z = 4;
  const materials = layers.map((image) => {
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  });
  const [material, hem, cord] = materials;
  const geometry = buildRelief(depth);
  const main = id === 'akihiro' ? rigAkihiro(geometry, material) : null;
  const rig = main ?? rigRoster(id, geometry, material);
  const panel = main && attachHem(main.hips, hem, cord);
  const params = new URLSearchParams(window.location.search);
  const fx = params.get('portrait') === 'live' ? params.get('fx') : null;
  const aura = main && fx !== 'off' && !params.has('hem')
    ? attachAura(main.grip, fx === 'fire' ? 'fire' : 'storm', material, hem)
    : 'anchors' in rig && fx !== 'off' ? attachRosterAura(id, rig.anchors) : null;
  if (panel) {
    const view = params.get('portrait') === 'live' && params.get('hem');
    material.visible = cord.visible = view !== 'solo';
    hem.visible = view !== 'off';
  }
  scene.add(rig.mesh);
  const resize = () => {
    const width = Math.min(1440, Math.round(canvas.clientWidth * Math.max(1, devicePixelRatio)));
    renderer.setSize(Math.max(1, width), Math.max(1, Math.round(width * 4 / 3)), false);
  };
  resize();
  window.addEventListener('resize', resize);
  const start = performance.now();
  let frame = 0;
  let last = -100;
  const draw = (time: number) => {
    frame = requestAnimationFrame(draw);
    if (time - last < 32 || document.hidden) return;
    last = time;
    const t = (time - start) / 1000;
    const phase = rig.update(t);
    panel?.update(phase);
    aura?.update(phase, t);
    renderer.render(scene, camera);
  };
  draw(start);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    aura?.dispose();
    rig.dispose();
    geometry.dispose();
    panel?.dispose();
    for (const layer of materials) {
      layer.map?.dispose();
      layer.dispose();
    }
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
