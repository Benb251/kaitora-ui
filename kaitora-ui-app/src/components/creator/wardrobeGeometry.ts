import * as T from 'three';
import { laySilk } from './silkPanels';

// All coordinates are in the exported scene, including the HeroRoot transform.
// x, belt height, front surface, clasp height, robe hem.
export const tailoring: Record<string, number[]> = {
  akihiro: [.148,1.405,.816,.192,.82],
  ayame: [-.022,1.455,.681,.204,.95],
  yukina: [.111,1.092,.516,.217,.70],
  jorogumo: [0,1.219,.660,.226,.775],
};

/** Use the authored garment as the cutting pattern. Each side runs from the
 * bodice towards the cuff. Keep the GLB UVs intact for the original look. */
export function tailor(mesh: T.Mesh, root: T.Group, id: string) {
  const [cx, belt, , , hem] = tailoring[id];
  const geo = mesh.geometry = mesh.geometry.clone();
  const attr = geo.getAttribute('position');
  const source = Float32Array.from(attr.array);
  const local = root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const inverse = local.clone().invert();
  const p = new T.Vector3();
  laySilk(mesh,local);
  const toRoot=new T.Matrix3().getNormalMatrix(local);
  const fromRoot=new T.Matrix3().getNormalMatrix(inverse);
  const n=new T.Vector3();
  const normal=geo.getAttribute('normal');
  const normals=Float32Array.from(normal.array);
  const free = new Float32Array(attr.count);
  for (let i=0; i<attr.count; i++) {
    p.fromBufferAttribute(attr,i).applyMatrix4(local);
    free[i] = T.MathUtils.smoothstep(belt - p.y, .115, belt - hem);
  }
  return (style: number) => {
    attr.array.set(source);
    normal.array.set(normals);
    if (style) for (let i=0; i<attr.count; i++) {
      const f=free[i];
      if (!f) continue;
      p.fromBufferAttribute(attr,i).applyMatrix4(local);
      // Apply the inverse transpose of the flare to the authored normals.
      const s=style===1 ? .09 : .22, z=style===1 ? .035 : .065, h=style===1 ? .066 : .015;
      const range=belt-hem-.115;
      const t=T.MathUtils.clamp((belt-p.y-.115)/range,0,1);
      const slope=-6*t*(1-t)/range;
      n.fromBufferAttribute(normal,i).applyMatrix3(toRoot);
      n.x /= 1+s*f;
      n.y = (n.y-slope*((p.x-cx)*s*n.x+z*n.z))/(1-h*slope);
      n.applyMatrix3(fromRoot).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
      p.x += (p.x-cx)*f*(style===1 ? .09 : .22);
      p.z += f*(style===1 ? .035 : .065);
      p.y -= f*(style===1 ? .066 : .015);
      p.applyMatrix4(inverse);
      attr.setXYZ(i,p.x,p.y,p.z);
    }
    normal.needsUpdate=true;
    attr.needsUpdate=true;
    geo.computeBoundingSphere();
  };
}
