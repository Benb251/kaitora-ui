import * as T from 'three';
import { tailoring } from './wardrobeGeometry';

// Retire only the clasp components. The belt and supporting knots stay in place.
const clasps: Record<string,RegExp> = {
  akihiro: /^NV1__ornate_helmet_3d_model0(01|07|14|15)_baked|Meshes023_baked/,
  ayame: /Meshes0(04|11|14|18)_baked/,
  yukina: /Meshes0(01|15)_baked/,
  jorogumo: /elaborate_kimono_3d_model00[2-5]_baked|Meshes0(12|15|18)_baked/,
};
export function createJewelry(root:T.Group, id:string, parts:T.Mesh[], stones:T.Texture[]) {
  const [x,y,z,height]=tailoring[id];
  const previous=parts.filter(m=>clasps[id].test(m.name));
  const pendants = stones.map((map, index) => {
    const image = map.image as HTMLImageElement;
    const width = height*image.width/image.height;
    const surface = new T.PlaneGeometry(width,height,36,44);
    const pos=surface.getAttribute('position');
    for(let i=0; i<pos.count; i++) {
      const u=pos.getX(i)/width, v=pos.getY(i)/height;
      pos.setZ(i,.016*(1-4*u*u)-.013*(v+.5));
    }
    surface.computeVertexNormals();
    const material = new T.MeshStandardMaterial({
      map, bumpMap:map, bumpScale:.0018, alphaTest:.43, alphaToCoverage:true,
      roughness:.5, metalness:.08, side:T.DoubleSide,
    });
    const jewel = new T.Mesh(surface,material);
    jewel.name = index ? 'Koi_Jade' : 'Phoenix_Ruby';
    jewel.position.set(x, y-height*.5, z);
    const mount = new T.Mesh(new T.TorusGeometry(.012, .0029, 8, 32),
      new T.MeshStandardMaterial({color:0xf2b759, metalness:.42, roughness:.32}));
    mount.position.set(0,height/2-.003,-.001);
    jewel.add(mount);
    root.add(jewel);
    return jewel;
  });
  return (style:number, color:string) => {
    for (const m of previous) m.visible=!style;
    pendants.forEach((j,i)=>{
      j.visible = style === i+1;
      j.material.color.set(color || '#ffffff').lerp(new T.Color(1,1,1),.28);
    });
  };
}
