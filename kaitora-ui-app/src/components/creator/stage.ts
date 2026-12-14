import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadCollection } from './wardrobeCouture';
import { tailoring } from './wardrobeGeometry';
import { prepareWardrobe } from './wardrobe';
import { prepareFace } from './face';
import { landmarksFor } from './faceLandmarks';
import type { Appearance } from './appearance';

const models: Record<string, string> = {
  akihiro: 'nv1_akihiro', ayame: 'nv2_ayame', yukina: 'nv3_yukina', jorogumo: 'nv4_kagetsura',
};
function disposeModel(root: T.Group) {
  const textures = new Set<T.Texture>();
  root.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    o.geometry.dispose();
    for (const mat of [o.material].flat()) {
      for (const value of Object.values(mat)) if (value instanceof T.Texture) textures.add(value);
      mat.dispose();
    }
  });
  for (const tex of textures) { tex.dispose(); if (typeof ImageBitmap !== 'undefined' && tex.image instanceof ImageBitmap) tex.image.close(); }
}

export function startStage(canvas: HTMLCanvasElement, id: string, onState: (state: 'ready' | 'error') => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const w = Math.max(canvas.clientWidth, 1), h = Math.max(canvas.clientHeight, 1);
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-w/h/2, w/h/2, .5, -.5, .01, 35);
  const light = (color: number, power: number, x: number, y: number, z: number) => {
    const sun = new T.DirectionalLight(color, power);
    sun.position.set(x,y,z); scene.add(sun);
  };
  scene.add(new T.HemisphereLight(0xfff9f4, 0xe2bdd4, 1.6));
  light(0xffebcf, 2.15, 3, 5, 4); light(0xb8dbff, 1.1, -4, 1, 3); light(0xffe6b7, 3, -2, 3, -4);
  const controller = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let collection: T.Texture[] = [];
  let model: T.Group | undefined;
  let values: Appearance | undefined;
  let edit: ((v: Appearance) => void) | undefined;
  let focus = 'eye', raf = 0;
  let frame: ((instant?: boolean) => void) | undefined;
  let failed = false;
  const fail = (e: unknown) => {
    if (controller.signal.aborted || failed) return;
    failed = true; cancelAnimationFrame(raf); console.error('Creator 3D', e); onState('error');
  };
  canvas.addEventListener('webglcontextlost', fail, { signal: controller.signal });
  async function load() {
    const resp = await fetch('/assets/models/' + models[id] + '.glb', {signal: controller.signal});
    if (!resp.ok) throw Error('GLB ' + resp.status);
    const loader = new GLTFLoader();
    // The Akihiro export has missing WebP references but retains its image order.
    loader.register(parser => ({ name: 'KaitoraImages', beforeRoot: async () => {
      parser.json.textures.forEach((tex: {source?: number; extensions?: {EXT_texture_webp?: unknown}}, i: number) => {
        if (tex.source == null && !tex.extensions?.EXT_texture_webp && parser.json.images[i]) tex.source = i;
      });
    }}));
    const gltf = await loader.parseAsync(await resp.arrayBuffer(), '');
    const root = gltf.scene;
    if (controller.signal.aborted) { disposeModel(root); return; }
    model = root;
    root.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(root);
    const textures = await loadCollection();
    if (controller.signal.aborted) { textures.forEach(t => t.dispose()); return; }
    collection = textures;
    const dress = prepareWardrobe(root, id, textures, schedule, controller.signal);
    const face = prepareFace(root,id);
    edit = v => { dress(v); face.update(v); };
    if (values) edit(values);
    scene.add(root);
    const head = landmarksFor(id);
    const size = face.eye.distanceTo(face.lips);
    const middle = bounds.getCenter(new T.Vector3());
    const headAxis = new T.Vector3(Math.sin(head.yaw),0,Math.cos(head.yaw));
    const neck = face.eye.clone().addScaledVector(headAxis, -1.25 * size);
    const up = new T.Vector3(0,1,0);
    const bust = neck.clone().addScaledVector(up, -size * 4.7);
    const hair = neck.clone().addScaledVector(up, size * (id === 'yukina' ? 2.75 : 1.1));
    const [x, belt, z, length] = tailoring[id];
    const badge = new T.Vector3(x,belt - length*.4,z);
    const garment = new T.Vector3(x,belt + .065,z);
    const views: Record<string, [T.Vector3, number, number, number]> = {
      eye: [face.eye, size * 6.25, head.yaw, 0], brow: [face.brow, size * 5.2, head.yaw, .065],
      lips: [face.lips, size * 5, head.yaw, -.05], nose: [face.nose, size * 4.9, head.yaw + .53, .035],
      voice: [face.lips, size * 7, head.yaw, 0],
      style: [hair, size * (id === 'yukina' ? 16 : 11.5), head.yaw - .32, .07],
      color: [hair, size * 10, head.yaw + .3, .02],
      outfit: [garment, 1.45, 0, 0], trim: [badge, .68, 0, .014],
      preset: [middle, 2.56, 0, .04], roster: [bust, size * 24, head.yaw * .6, 0],
    };
    let yaw = 0, elevation = 0, span = 1, prev = 0;
    const target = new T.Vector3();
    frame = (instant = false) => {
      const now = performance.now();
      const dt = Math.min((now - prev) / 1000, .08); prev = now;
      // Keep the ponytail in profile while previewing its color.
      const [point, height, direction, pitch] = views[focus] ?? views.preset;
      const fixed = id === 'ayame' && !!values?.hairStyle;
      const tilt = fixed ? .07 : pitch;
      const angle = fixed ? head.yaw - .32 : focus === 'color' && values?.hairStyle === 1 ? head.yaw - .58 : direction;
      const factor = instant || reduced.matches ? 1 : 1 - Math.exp(-12 * dt);
      const turn = T.MathUtils.euclideanModulo(angle - yaw + Math.PI, Math.PI * 2) - Math.PI;
      const d = Math.abs(turn) + Math.abs(tilt - elevation) + target.distanceTo(point) + Math.abs(height - span);
      target.lerp(point, factor); yaw += turn * factor;
      elevation += (tilt - elevation) * factor;
      span += (height - span) * factor;
      camera.zoom = 1 / span;
      camera.updateProjectionMatrix();
      camera.position.setFromSphericalCoords(8, Math.PI / 2 - elevation, yaw).add(target);
      camera.lookAt(target); renderer.render(scene, camera);
      if (factor < 1 && d > .00012) schedule();
    };
    frame(true); onState('ready');
  }
  function schedule() {
    if (raf || !frame || failed) return;
    raf = requestAnimationFrame(() => { raf = 0; frame?.(); });
  }
  const resize = new ResizeObserver(() => {
    const width = Math.max(canvas.clientWidth, 1), height = Math.max(canvas.clientHeight, 1);
    renderer.setSize(width, height, false);
    camera.left = -width / height / 2;
    camera.right = width / height / 2;
    camera.updateProjectionMatrix();
    schedule();
  });
  resize.observe(canvas);
  load().catch(fail);
  return {
    update(v: Appearance) { values = v; edit?.(v); schedule(); },
    focus(next: string, instant = false) {
      focus = next;
      if (instant && frame) frame(true);
      else schedule();
    },
    dispose() {
      controller.abort(); resize.disconnect(); cancelAnimationFrame(raf); if (model) disposeModel(model); collection.forEach(t=>t.dispose()); renderer.dispose();
    },
  };
}
