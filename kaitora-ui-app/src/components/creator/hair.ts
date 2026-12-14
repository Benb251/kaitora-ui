import { prepareAyameHair } from './ayameHair';
import * as T from 'three';
import { landmarksFor } from './faceLandmarks';
import { HairBuilder } from './hairGeometry';
import type { WardrobeValues } from './wardrobe';

const palette: Record<string, string> = {
  akihiro: '#8fcaf7', yukina: '#873e30', jorogumo: '#e38949',
};

function sculpt(id: string, tied: boolean) {
  const hair = new HairBuilder(id);
  const dragon = id === 'akihiro', stag = id === 'yukina';
  const sharp = dragon || stag;
  const w = dragon ? 89 : stag ? 79 : 87;
  const crown = sharp ? 122 : 128;
  hair.cap(w, crown - 10, 95);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      if (tied) {
        // Temple sweeps converge underneath the high tie.
        hair.lock([[s*(56-48*u),18+48*u,-32+33*u], [s*(w-57*u*u),32+83*u,-52+41*u],
          [s*(w-6-45*u*u),52+77*u,-108+37*u], [s*(39-u*21),114+19*u,-150],[0,143,-164]],
          27, 16,[s, u, .25],.79+.2*u);
      } else {
        // Graduated bob, feathered at the nape for the two horned silhouettes.
        const a = (i+.45)*.329, x = s*Math.sin(a), z = -Math.cos(a);
        const hem = sharp ? -80+68*u : -142+58*u;
        hair.lock([[x*30,85,-65+z*35],[x*74,96,-70+z*76],[x*(w+12),34,-74+z*101],
          [x*(w+14),hem*.54,-73+z*107],[x*(w+(sharp?65:8)),hem,-83+z*120]],
          33,23,[x,0,z],.78+.12*u,[x*12,-35,z*8]);
      }
    }
    const end = tied ? (sharp ? -96 : -173) : (sharp ? -47 : s<0 ? -164 : -94);
    hair.lock([[s*47,76,-44],[s*(w-12),51,-12],[s*(w-7),-10,-9],
      [s*(w-12),end*.74,5],[s*(w-(sharp?13:31)),end,26]],tied?14:22,12,[s*.6,0,1],1,[s*6,end*.28,3]);
    if (tied) {
      for (let i = 0; i < 3; i++) {
        const d = i*17;
        hair.lock([[s*(9+d),44-d*.45,-6],[s*(21+d),75-d*.53,6-d*.41],
          [s*(22+d),120-d*.57,-31],[s*(15+d),134-d*.48,-91],[0,142,-163]],
          18,15,[s*.22,1,1],1.06-i*.09);
      }
      hair.lock([[s*13,87,-17],[s*37,72,4],[s*66,45,4],[s*90,31,-17],[s*(sharp?142:105),sharp?64:23,-61]],15,9,[0,0,1],1.08);
    } else {
      for (let i=0; i<3; i++) {
        hair.lock([[s*15,79,-93],[s*43,109-i*12,-84-i*17],[s*83,80-i*13,-76-i*22],
          [s*96,20-i*15,-70-i*26],[s*(sharp?148-i*14:102),sharp?5-i*22:-113-i*14,-125-i*21]],
          26,19,[s,0,.4],.97-i*.1,[s*7,-32,-14]);
      }
    }
  }
  if (tied) {
    const fan = dragon ? 132 : stag ? 90 : 122;
    const fall = dragon ? 91 : stag ? 124 : 158;
    // Outer strands curl back across the cascade. Vary their separate arcs
    // so that the contours don't all break at the same height.
    for (let i = -5; i <= 5; i++) {
      const u = i / 5, wave = Math.sin(i * 2), side = u * fan;
      const drop = -fall + (sharp ? 117 : 91)*u*u + wave*31;
      const z = -306 + u*44 + Math.cos(i*3)*32;
      const flare = dragon ? 49 : stag ? 28 : -72;
      hair.lock([[u*8,120,-138],[u*21,157,-182],[u*54-13,191-53*u*u+wave*13,-224],
        [side*.81-36,110-45*u*u,z],[side-61+wave*16,56+drop*.53,z+22+wave*32],
        [side*.88-74+wave*24,drop,z-48],
        [side*.7-66+wave*46-flare,drop-(32+wave*18),z-93+wave*40]],
        27+wave*4,29+wave*5,[u*.5,.45,1],.9-.14*(i%3),[-13,-59,-12]);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const d = i * 15;
      hair.lock([[43,79,-91],[40-d*.48,107+d*.37,-42-d],[4-d*.6,85+d,-1-d*.7],
        [-49-d*.48,58+d,14-d*.52],[-84-d*.53,41+d,-2-d*.7],
        [sharp?-135-d:-97+d*.36,sharp?68+d:-34-d,-61-d]],22,18,[-.25,.48,1],1.12-i*.06,[-13,0,-9]);
    }
    hair.lock([[38,88,-52],[28,73,11],[-2,61,24],[-40,51,24],[-80,45,14]],13,9,[0,0,1],1.18);
    hair.lock([[31,90,-43],[60,73,3],[79,43,2],[104,40,-46],[122,67,-76]],22,16,[.65,.2,1]);
  }
  return hair.build();
}

export function prepareHair(root: T.Group, id: string, original: T.Mesh[], redraw: () => void, signal: AbortSignal) {
  if (id === 'ayame') return prepareAyameHair(root, original, redraw, signal);
  const head = landmarksFor(id);
  const anchor = new T.Group();
  anchor.position.copy(head.eye); anchor.rotation.y = head.yaw;
  anchor.scale.setScalar(.001 * head.scale);
  root.add(anchor);
  const styles = new Map<number, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>();
  return ({ hairStyle, hairLength, hairColor }: WardrobeValues) => {
    for (const mesh of original) mesh.visible = hairStyle === 0;
    for (const [key, mesh] of styles) mesh.visible = key === hairStyle;
    if (!hairStyle) return;
    let mesh = styles.get(hairStyle);
    if (!mesh) {
      const material = new T.MeshStandardMaterial({vertexColors:true, roughness:.44});
      mesh = new T.Mesh(sculpt(id, hairStyle === 1), material);
      mesh.name = hairStyle === 1 ? 'HighTail' : 'SideSweep';
      anchor.add(mesh); styles.set(hairStyle, mesh);
    }
    mesh.material.color.set(hairColor || palette[id]);
    mesh.morphTargetInfluences![0] = T.MathUtils.clamp((hairLength - 50) / 50, -1, 1);
  };
}
