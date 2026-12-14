import * as THREE from 'three';

// Surface centres in the coordinates of each exported GLB, after the root transform.
const heads = {
  akihiro: { eyes:[[.120,1.8507,.64924],[.1712,1.8507,.64921]], brow:[.1456,1.8637,.6595], nose:[.1459,1.8241,.67358], lips:[.1456,1.8024,.6595], yaw:0, scale:.834, radius:.0048 },
  ayame: { eyes:[[-.04632,1.80647,.42459],[-.00459,1.8053,.47071]], brow:[-.0348,1.825,.456], nose:[-.04872,1.767,.46866], lips:[-.037,1.747,.457], yaw:-.805, scale:1.01, radius:.0074 },
  yukina: { eyes:[[.1575,1.5457,.3839],[.1922,1.5436,.3458]], brow:[.180,1.561,.368], nose:[.1863,1.50875,.38003], lips:[.175,1.4884,.369], yaw:.835, scale:.963, radius:.0056 },
  jorogumo: { eyes:[[-.03269,1.5888,.52904],[.0323,1.5888,.52921]], brow:[0,1.603,.5333], nose:[0,1.555,.5583], lips:[0,1.531,.546], yaw:0, scale:.98, radius:.0075 },
};
export function landmarksFor(id: string) {
  const info = heads[id as keyof typeof heads] ?? heads.akihiro;
  const vector = (v:number[]) => new THREE.Vector3().fromArray(v);
  const eyes=info.eyes.map(vector);
  return {...info, eyes, eye:eyes[0].clone().lerp(eyes[1],.5), nose:vector(info.nose), lips:vector(info.lips), brow:vector(info.brow)};
}
