// Work in the original, unposed UVs so skinning and the loose hem carry the light.
uniform vec4 stormBeat; // wave height, charge, reflected light, strike strength
float falloff(vec2 d) { return exp(-dot(d, d)); }
vec3 stormReflection(vec2 uv, vec3 paint) {
  if (stormBeat.y + stormBeat.z < .001) return vec3(0.0);
  vec2 p = vec2(uv.x, 1.0 - uv.y);
  const vec3 blue = vec3(.025, .44, 1.0);
  const vec3 ice = vec3(.43, .97, 1.0);
#ifdef ON_HEM
  // The exposed, left-facing fold of the separate 328 x 522 crop.
  float fold = .58 - .55*p.y;
  float reflected = falloff((p - vec2(fold, .69)) / vec2(.34, .30));
  float edge = falloff(vec2((p.x - fold)/.085, (p.y - .66)/.23));
  return stormBeat.z * (blue * reflected * (.25 + .61*paint.b) + ice * edge * .16);
#else
  p *= vec2(618.,824.);
  // Emphasize the ridges already painted into the scales and knuckles.
  float detail = min(1., length(vec2(dFdx(paint.g), dFdy(paint.g))) * 6.);
  if (p.x < 150. || p.x > 307. || p.y < 180. || p.y > 510.) return vec3(0.);
  float axis = 236. - .36*(p.y-226.) + 14.*smoothstep(368.,418.,p.y);
  float dx = p.x - axis;
  float radius = mix(29.,17.,smoothstep(275.,380.,p.y));
  float arm = 1. - smoothstep(radius*.65,radius+6.,abs(dx));
  arm *= smoothstep(189.,215.,p.y) * (1.-smoothstep(416.,438.,p.y));
  float wave = p.y + dx*.38 - stormBeat.x;
  float pass = falloff(vec2(dx/radius, wave/40.));
  float ridge = falloff(vec2(wave/15.,0.));
  vec3 charge = blue * pass * (.27 + .40*paint.b) + ice * ridge * (.05 + detail*.92);
  vec3 reflected = blue * falloff((p-vec2(189.,427.))/vec2(24.,31.)) * (.39 + detail*.48);
  reflected += ice * falloff((p-vec2(187.,433.))/vec2(22.,9.)) * (.23 + detail*.45);
  // Catch the rim on the tail immediately behind the hand.
  float tail = falloff((p-vec2(174.,467.))/vec2(28.,25.));
  return arm * (charge*stormBeat.y + reflected*stormBeat.z)
      + tail * blue * stormBeat.z * (.13 + detail*.43);
#endif
}
