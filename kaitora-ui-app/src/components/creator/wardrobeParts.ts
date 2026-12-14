import * as T from 'three';
export type WardrobeRole = 'hair' | 'outfit' | 'trim';

// Keep the GLB normal map and use its authored albedo for the folds and piping.
export function decorateMaterial(source: T.MeshStandardMaterial, role: WardrobeRole, maps: T.Texture[]) {
  const material = source.clone();
  const tint = { value: new T.Color() }, enabled = { value: 0 };
  const textile = { value: maps[0] }, wearing = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.wardrobeTint = tint;
    shader.uniforms.wardrobeTintOn = enabled;
    let replace = '';
    if (role === 'outfit') {
      shader.uniforms.brocadeMap = textile;
      shader.uniforms.newFabric = wearing;
      shader.vertexShader = 'attribute vec3 brocade; varying vec3 clothUV;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n clothUV=brocade;');
      shader.fragmentShader = 'varying vec3 clothUV; uniform sampler2D brocadeMap; uniform float newFabric;\n' + shader.fragmentShader;
      // Keep satin dark between the highlights. The GLBs use very bright rim lights.
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        if(newFabric > .5) {
          vec3 sheen = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
          outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * .93 + sheen * .32;
        }
        #include <opaque_fragment>`);
      replace = `if(newFabric > 0.5) {
          vec3 old = diffuseColor.rgb;
          vec3 dye = newFabric < 1.5 ? vec3(.33,.013,.019) : vec3(.011,.057,.137);
          if(wardrobeTintOn > 0.5) dye=wardrobeTint;
          vec2 dist=min(clothUV.xy,1.-clothUV.xy);
          float edge=smoothstep(.06,.15,min(dist.x,dist.y))*clothUV.z;
          vec3 thread=texture2D(brocadeMap,clamp(clothUV.xy,.06,.94)).rgb;
          float embroidery=edge*smoothstep(.029,.19,thread.g);
          float gold=smoothstep(.045,.225,old.r-old.b)*smoothstep(.02,.13,old.g)
            *smoothstep(.03,.22,old.g/(old.r+.001));
          float border=smoothstep(.06,.26,old.g-old.r)*smoothstep(.16,.46,old.b);
          vec3 trim=newFabric < 1.5 ? vec3(.74,.36,.064) : vec3(.35,.69,.70);
          float shade=clamp(pow(lightness*5.,.50),.235,1.55);
          vec3 silk=mix(dye,thread,embroidery*.92);
          silk=mix(silk,trim,max(border,gold)*.73);
          diffuseColor.rgb=silk*shade;
        } else `;
    }
    shader.fragmentShader = 'uniform vec3 wardrobeTint; uniform float wardrobeTintOn;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float lightness = dot(diffuseColor.rgb, vec3(0.2126,0.7152,0.0722));
      ${replace}if (wardrobeTintOn > 0.5) {
        diffuseColor.rgb = wardrobeTint * (0.06 + 1.2 * pow(lightness,0.72));
      }`);
  };
  material.customProgramCacheKey = () => 'kaitora-fabric-'+role;
  return { material, update(color: string, style: number) {
    enabled.value = color ? 1 : 0;
    if (color) tint.value.set(color);
    wearing.value = style;
    textile.value = maps[style === 2 ? 1 : 0];
    const silk = role === 'outfit' && !!style;
    material.roughness = silk ? .81 : source.roughness;
    material.metalness = silk ? 0 : source.metalness;
    material.opacity = silk ? 1 : source.opacity;
  }};
}
