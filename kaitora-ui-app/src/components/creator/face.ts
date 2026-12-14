import * as THREE from 'three';
import { landmarksFor } from './faceLandmarks';

export interface FaceValues {
  irisColor: string; irisSize: number; brightness: number; saturation: number;
  eyeStyle: number; browHeight: number; browTilt: number; noseWidth: number;
  noseHeight: number; lipWidth: number; lipFullness: number; lipColor: string;
}

/** Call once on the original GLTF scene, before adding viewer scale or rotation. */
export function prepareFace(root: THREE.Group, id: string) {
  root.updateMatrixWorld(true);
  const l = landmarksFor(id), scale = l.scale;
  const right = new THREE.Vector3(Math.cos(l.yaw), 0, -Math.sin(l.yaw));
  const forward = new THREE.Vector3(Math.sin(l.yaw), 0, Math.cos(l.yaw));
  const uniforms = {
    faceBrightness: { value: 1 }, faceSaturation: { value: 1 },
    faceLipColor: { value: new THREE.Color('#a74865') }, faceLipMix: { value: 0 },
    faceLipPoint: { value: l.lips.clone() }, faceRight: { value: right },
    faceForward: { value: forward }, faceScale: { value: scale },
  };
  const irisUniforms = { irisColor: { value: new THREE.Color('#d6ac64') }, style: { value: 0 } };
  const irisRadius = { value: l.radius };
  const records: { mesh: THREE.Mesh; rest: Float32Array; world: Float32Array; inverse: THREE.Matrix4 }[] = [];
  const point = new THREE.Vector3();
  // All further setup and edits use rest positions, preventing accumulated drift.
  const skinMeshes: THREE.Mesh[] = [];
  root.traverse(o => { if (o instanceof THREE.Mesh && o.name !== 'Wardrobe_Yukina_Hair' && (Array.isArray(o.material) ? o.material : [o.material]).some(m => /body/i.test(m.name))) skinMeshes.push(o); });
  for (const mesh of skinMeshes) {
    if (!new THREE.Box3().setFromObject(mesh).expandByScalar(.09).containsPoint(l.eye)) continue;
    mesh.geometry = mesh.geometry.clone();
    const position = mesh.geometry.getAttribute('position');
    const rest = new Float32Array(position.array), world = new Float32Array(rest.length);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      point.toArray(world, i * 3);
    }
    mesh.geometry.setAttribute('creatorFacePoint', new THREE.BufferAttribute(world, 3));
    records.push({ mesh, rest, world, inverse: mesh.matrixWorld.clone().invert() });
    const patch = (original: THREE.Material) => {
      const material = original.clone();
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms, irisUniforms, { irisRadius, leftEye: {value:l.eyes[0]}, rightEye: {value:l.eyes[1]} });
        shader.vertexShader = 'attribute vec3 creatorFacePoint; varying vec3 vCreatorFace;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCreatorFace=creatorFacePoint;');
        shader.fragmentShader = `varying vec3 vCreatorFace;
uniform float faceBrightness,faceSaturation,faceLipMix,faceScale;
uniform vec3 leftEye,rightEye,irisColor;
uniform float irisRadius,style;
uniform vec3 faceLipColor,faceLipPoint,faceRight,faceForward;
` + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vec3 faceDelta=vCreatorFace-faceLipPoint;
float lipX=dot(faceDelta,faceRight)/(0.024*faceScale);
float lipY=faceDelta.y/(0.007*faceScale);
float lipZ=dot(faceDelta,faceForward)/(0.016*faceScale);
float lipMask=(1.-smoothstep(.5,1.,lipX*lipX+lipY*lipY))* (1.-smoothstep(.4,1.,abs(lipZ)));
diffuseColor.rgb=mix(diffuseColor.rgb,faceLipColor,lipMask*faceLipMix*.85);
float faceLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
vec3 eyeDelta = vCreatorFace - (distance(vCreatorFace,leftEye)<distance(vCreatorFace,rightEye)?leftEye:rightEye);
vec2 uvEye = vec2(dot(eyeDelta,faceRight),eyeDelta.y);
vec2 p=uvEye/irisRadius;
float r=length(p), a=atan(p.y,p.x);
float fiber=.5+.5*sin(a*32.+sin(a*9.)*2.+r*15.);
float pupil=1.-smoothstep(.35,.46,r);
if(style>.5 && style<1.5) pupil=1.-smoothstep(.8,1.,length(p/vec2(.16,.68)));
if(style>1.5 && style<2.5) pupil=1.-smoothstep(.49,.62,r/(.68+.32*cos(a*5.)));
vec3 pigment=mix(vec3(dot(irisColor,vec3(.21,.72,.07))),irisColor,faceSaturation)*faceBrightness;
vec3 c=pigment*(.75+.4*fiber-.48*p.y);
if(style>2.5) c+=pigment*2.*exp(-abs(r-.7)*19.);
c=mix(c,vec3(.006,.008,.019),pupil);
c*=1.-.86*smoothstep(.72,.99,r);
c+=vec3(1.)*exp(-dot(p-vec2(-.27,.32),p-vec2(-.27,.32))*65.);
float depthMask=1.-smoothstep(.002*faceScale,.005*faceScale,abs(dot(eyeDelta,faceForward)));
float eyelid=1.-smoothstep(.0031,.0059,abs(uvEye.y)/faceScale);
float eyeMask=(1.-smoothstep(.9,1.05,r))*depthMask*eyelid;
diffuseColor.rgb=mix(diffuseColor.rgb,c,eyeMask);
totalEmissiveRadiance+=c*eyeMask*.35;`);
      };
      material.customProgramCacheKey = () => 'creator-face-v1';
      return material;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(patch) : patch(mesh.material);
  }
  let lastGeometry = '';
  const centered = (n: number) => (THREE.MathUtils.clamp(Number.isFinite(n) ? n : 50, 0, 100) - 50) / 50;
  const delta = new THREE.Vector3(), browPoint = new THREE.Vector3();
  function weight(origin: THREE.Vector3, x: number, y: number, z: number) {
    delta.copy(point).sub(origin);
    const a = delta.dot(right) / (x * scale), b = delta.y / (y * scale), c = delta.dot(forward) / (z * scale);
    return Math.exp(-2 * (a * a + b * b + c * c));
  }
  function update(v: FaceValues) {
    uniforms.faceBrightness.value = 1 + centered(v.brightness) * .55;
    uniforms.faceSaturation.value = 1 + centered(v.saturation) * .85;
    uniforms.faceLipMix.value = /^#[0-9a-f]{6}$/i.test(v.lipColor) ? 1 : 0;
    if (uniforms.faceLipMix.value) uniforms.faceLipColor.value.set(v.lipColor);
    if (/^#[0-9a-f]{6}$/i.test(v.irisColor)) irisUniforms.irisColor.value.set(v.irisColor);
    irisUniforms.style.value = THREE.MathUtils.clamp(Math.round(v.eyeStyle || 0), 0, 3);
    irisRadius.value = l.radius * (1 + centered(v.irisSize) * .44);
    const key = [v.browHeight, v.browTilt, v.noseWidth, v.noseHeight, v.lipWidth, v.lipFullness].join(',');
    if (key === lastGeometry) return;
    lastGeometry = key;
    for (const { mesh, rest, world, inverse } of records) {
      const positions = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < positions.count; i++) {
        point.fromArray(world, i * 3);
        const nw = weight(l.nose, .027, .029, .030), lw = weight(l.lips, .035, .017, .026);
        const nx = delta.copy(point).sub(l.nose).dot(right);
        const lx = delta.copy(point).sub(l.lips).dot(right), ly = point.y - l.lips.y;
        const bx = delta.copy(point).sub(l.brow).dot(right);
        const browOrigin = browPoint.copy(l.brow).addScaledVector(right, Math.sign(bx) * .032 * scale);
        const bw = weight(browOrigin, .032, .012, .028);
        if (nw + lw + bw < .0001) { positions.setXYZ(i, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]); continue; }
        point.addScaledVector(right, nx * centered(v.noseWidth) * .65 * nw + lx * centered(v.lipWidth) * .55 * lw);
        point.y += centered(v.noseHeight) * .012 * scale * nw + ly * centered(v.lipFullness) * 1.15 * lw + bw * (centered(v.browHeight) * .012 * scale + centered(v.browTilt) * (Math.abs(bx) - .032 * scale) * .4);
        point.addScaledVector(forward, centered(v.lipFullness) * .003 * scale * lw);
        point.applyMatrix4(inverse); positions.setXYZ(i, point.x, point.y, point.z);
      }
      positions.needsUpdate = true;
      mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere(); mesh.geometry.computeBoundingBox();
    }
  }
  return { eye: l.eye, nose: l.nose, lips: l.lips, brow: l.brow, update };
}
