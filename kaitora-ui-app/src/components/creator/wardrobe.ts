import { prepareHair } from './hair';
import * as THREE from 'three';
import { createCouture } from './wardrobeCouture';
import { decorateMaterial, type WardrobeRole } from './wardrobeParts';

export interface WardrobeValues {
  hairStyle: number; hairColor: string; hairLength: number;
  outfitStyle: number; outfitColor: string; trimStyle: number; trimColor: string;
}

/** The Yukina export packs hair, face and neck into one mesh and atlas.
 * Extract only the authored hair atlas islands; skin vertices are never moved. */
function isolateYukinaHair(mesh: THREE.Mesh): THREE.Mesh | null {
  const geometry = mesh.geometry, pos = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv'), index = geometry.index;
  if (!uv || !index) return null;
  const hair: number[] = [], skin: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const u = ids.reduce((s, j) => s + uv.getX(j), 0) / 3;
    const v = ids.reduce((s, j) => s + uv.getY(j), 0) / 3;
    const y = ids.reduce((s, j) => s + pos.getY(j), 0) / 3;
    const isHair = (u < 0.39 && v > 0.72) || (u > 0.65 && v > 0.39 && y > 1.18) || y > 1.225;
    (isHair ? hair : skin).push(...ids);
  }
  if (!hair.length) return null;
  const head = geometry.clone(); head.setIndex(skin); mesh.geometry = head;
  const locks = geometry.clone(); locks.setIndex(hair);
  // Compacting preserves attributes while excluding all skin vertices from bounds.
  const compact = locks.toNonIndexed(); locks.dispose();
  const result = new THREE.Mesh(compact, mesh.material);
  result.name = 'Wardrobe_Yukina_Hair'; result.castShadow = mesh.castShadow;
  result.receiveShadow = mesh.receiveShadow; mesh.add(result);
  return result;
}

function meshRole(mesh: THREE.Mesh): WardrobeRole | null {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const name = material.name.toLowerCase();
  // Several ornaments share the hair atlas, but should follow accessory edits.
  if (/^NV2__Meshes(005|006|022|023|024|025|028|032|053)_baked$|^NV1__Meshes019_baked$/.test(mesh.name)) return 'trim';
  if (mesh.name === 'Wardrobe_Yukina_Hair' || /toc/.test(name)) return 'hair';
  // These GLB atlases mix cloth with lacquer, armor, beads and clasps.
  if (/^1ao|^1quan/.test(name)) {
    const part = String(mesh.userData.name || mesh.name).replace(/[. ]/g,'');
    if (/^NV1__/.test(part) && !/^NV1__(100[3-6]|2)_baked$/.test(part)) return 'trim';
    if (/^NV2__Meshes(003|004|007|008|011|013|014|018|019|027)_baked$/.test(part)) return 'trim';
    if (/^NV3__Meshes0(18|19|20|21)_baked$/.test(part)) return 'trim';
    if (part === 'NV4__Meshes002_baked') return 'trim';
    return 'outfit';
  }
  if (/^1rong|^1hoa|^1phukien|^1daythung|^1matna|^1than/.test(name)) return 'trim';
  return null;
}

export function prepareWardrobe(root: THREE.Group, id: string, maps: THREE.Texture[], redraw: () => void, signal: AbortSignal): (values: WardrobeValues) => void {
  const meshes: THREE.Mesh[] = [];
  root.traverse(object => { if ((object as THREE.Mesh).isMesh) meshes.push(object as THREE.Mesh); });
  if (/yukina|nv3|deer/i.test(id)) {
    for (const mesh of meshes.slice()) {
      if (/Meshes[._]?011_baked/.test(mesh.name)) {
        const hair = isolateYukinaHair(mesh); if (hair) meshes.push(hair);
      }
    }
  }
  root.updateMatrixWorld(true);
  const materials: { role: WardrobeRole; update: (color: string, style: number) => void }[] = [];
  for (const mesh of meshes) {
    const role = meshRole(mesh); if (!role) continue;
    const original = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const decorated = original.map(source => {
      if (!(source instanceof THREE.MeshStandardMaterial)) return source;
      const entry = decorateMaterial(source, role, maps); materials.push({ role, update: entry.update }); return entry.material;
    });
    mesh.material = Array.isArray(mesh.material) ? decorated : decorated[0];
  }
  const updateHair = prepareHair(root, id, meshes.filter(mesh => meshRole(mesh) === 'hair'), redraw, signal);
  const updateCouture = createCouture(root, id, meshes, meshes.filter(mesh => meshRole(mesh) === 'outfit'), maps);
  return values => {
    updateCouture(values);
    for (const entry of materials) {
      const style = entry.role === 'hair' ? 0 : entry.role === 'outfit' ? values.outfitStyle : values.trimStyle;
      const color = entry.role === 'hair' ? values.hairColor : entry.role === 'outfit' ? values.outfitColor : values.trimColor;
      entry.update(color, style);
    }
    updateHair(values);
  };
}
