import type { FaceValues } from './face';
import type { WardrobeValues } from './wardrobe';

export interface Appearance extends FaceValues, WardrobeValues {
  voice: number;
  pitch: number;
}
export type Looks = Record<string, Appearance>;
const irises: Record<string, string> = { akihiro: '#38b8e2', ayame: '#b663dd', yukina: '#66daba', jorogumo: '#f58447' };
export function original(id: string): Appearance {
  return {
    irisColor: irises[id], irisSize: 50, brightness: 50, saturation: 50, eyeStyle: 0,
    browHeight: 50, browTilt: 50, noseWidth: 50, noseHeight: 50,
    lipWidth: 50, lipFullness: 50, lipColor: '', hairStyle: 0, hairColor: '', hairLength: 50,
    outfitStyle: 0, outfitColor: '', trimStyle: 0, trimColor: '', voice: 0, pitch: 50,
  };
}
export function sameLook(a: Appearance, b: Appearance, visualOnly = false) {
  return (Object.keys(a) as (keyof Appearance)[]).every(k =>
    (k === 'hairLength' && !a.hairStyle && !b.hairStyle) ||
    (visualOnly && (k === 'voice' || k === 'pitch')) || a[k] === b[k]);
}
const key = 'kaitora.appearance.1.';
export function saveLook(id: string, value: Appearance) {
  try { localStorage.setItem(key + id, JSON.stringify(value)); return true; }
  catch { return false; }
}
export function readLooks(): Looks {
  const looks: Looks = {};
  for (const id of Object.keys(irises)) {
    const base = original(id);
    try {
      const saved = JSON.parse(localStorage.getItem(key + id) ?? 'null');
      if (!saved) continue;
      for (const k of Object.keys(base) as (keyof Appearance)[]) {
        const v = saved[k];
        if (typeof base[k] === 'number') {
          const max = k === 'eyeStyle' ? 3 : k.endsWith('Style') || k === 'voice' ? 2 : 100;
          if (Number.isInteger(v) && v >= 0 && v <= max) Object.assign(base, { [k]: v });
        } else if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) Object.assign(base, { [k]: v });
      }
      looks[id] = base;
    } catch { /* A corrupt or unavailable entry cannot block another hero. */ }
  }
  return looks;
}
