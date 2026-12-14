import * as T from 'three';

// Art direction for the current four GLB exports. Each key is a sewing panel
// identified by its first vertex after splitting at the authored UV seams.
// Parameters are the horizontal and vertical focal point and motif height.
const embroidery: Record<string,Record<number,number[]>> = {
  NV1__1003_baked: {0:[.5,.48,.73]},
  NV1__1004_baked: {0:[.52,.48,.64]},
  NV1__2_baked: {408:[.45,.49,.81]},
  NV2__animecharacter3dmodel002_baked: {
    4:[.50,.66,.64],271:[.5,.66,.64],1715:[.48,.63,.67],2261:[.5,.63,.67],
  },
  NV2__Meshes012_baked: {0:[.5,.47,1],1:[.5,.47,1],9:[.5,.47,1]},
  NV3__mythicmonk3dmodel002_baked: {4:[.56,.43,.96],2047:[.46,.43,.96],29:[.47,.44,1],2048:[.47,.44,1]},
  NV4__Meshes003_baked: {0:[.52,.54,.7],11:[.52,.54,.7]},
  NV4__Meshes007_baked: {1:[.5,.47,1],424:[.5,.47,1]},
};

/** Unwrap using the original UVs, preserving their local stretch and handedness.
 * The height of the vertices only tells us which end of a panel is up. */
export function laySilk(mesh:T.Mesh, local:T.Matrix4) {
  const geo=mesh.geometry, uv=geo.getAttribute('uv'), pos=geo.getAttribute('position');
  const key=String(mesh.userData.name || mesh.name).replace(/[. ]/g,'');
  const layout=embroidery[key];
  const coords=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  geo.setAttribute('brocade',coords);
  const index=geo.index;
  if(!layout || !uv || !index) return;

  const groups=Array.from({length:pos.count},(_,i)=>i);
  function group(i:number):number {
    while(groups[i]!==i) { groups[i]=groups[groups[i]]; i=groups[i]; }
    return i;
  }
  for(let i=0;i<index.count;i+=3) {
    const a=group(index.getX(i));
    groups[group(index.getX(i+1))]=a;
    groups[group(index.getX(i+2))]=a;
  }
  const panels=new Map<number,number[]>();
  groups.forEach((_,i)=>{
    const id=group(i);
    if(!panels.has(id)) panels.set(id,[]);
    panels.get(id)!.push(i);
  });
  const p=new T.Vector3();
  for(const vertices of panels.values()) {
    const art=layout[vertices[0]];
    if(!art) continue;
    const [x,y,scale]=art;
    const center=new T.Vector2(), up=new T.Vector2();
    for(const i of vertices) center.add(new T.Vector2(uv.getX(i),uv.getY(i)));
    center.divideScalar(vertices.length);
    for(const i of vertices) {
      const h=p.fromBufferAttribute(pos,i).applyMatrix4(local).y;
      up.x+=(uv.getX(i)-center.x)*h;
      up.y+=(uv.getY(i)-center.y)*h;
    }
    if(up.lengthSq()<1e-10) continue;
    up.normalize();
    const right=new T.Vector2(up.y,-up.x);
    const bounds=new T.Box2();
    for(const i of vertices) {
      const v=new T.Vector2(uv.getX(i),uv.getY(i));
      const u=v.dot(right), t=v.dot(up);
      bounds.expandByPoint(new T.Vector2(u,t));
      coords.setXY(i,u,t);
    }
    const size=bounds.getSize(new T.Vector2());
    const span=Math.max(.001,size.y*scale,size.x*.87*scale);
    for(const i of vertices) {
      const u=(coords.getX(i)-bounds.min.x-size.x*x)*1.5/span;
      const t=(coords.getY(i)-bounds.min.y-size.y*y)/span;
      coords.setXYZ(i,u+.5,t+.5,1);
    }
  }
}
