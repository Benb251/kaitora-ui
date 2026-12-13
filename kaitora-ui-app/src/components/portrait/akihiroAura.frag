// Positions use the rest pose of the grip, measured in portrait pixels.
uniform float phase;
uniform vec4 stormBeat;
varying vec2 point;
const float tau = 6.28318531;
float sq(float x) { return x*x; }
float glow(float d) { return exp(-sq(d)); }
float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031,.11369,.13787));
  v += dot(v, v.yzx+19.19);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}
// Premultiply each pass locally. The scene material expects straight alpha.
vec4 light = vec4(0.0);
void over(vec3 color, float strength) {
  float a = clamp(strength,0.0,1.0);
  light = mix(light, vec4(color,1.0), a);
}
float spine(float y) {
  return 184.0 + .46*(y-418.0) + 16.0*smoothstep(495.0,596.0,y)
       + 7.0*glow((y-596.0)/38.0) + 2.5*smoothstep(660.0,717.0,y);
}
float widthAt(float y) {
  return (7.0 + 10.0*glow((y-516.0)/24.0) + 11.5*glow((y-614.0)/46.0))
       * (1.0-smoothstep(646.0,717.0,y));
}
float flare(vec2 p) {
  return glow(length(p)/5.5) + .8*glow(length(p*vec2(.046,.92)))
       + .9*glow(length(p*vec2(1.2,.074)));
}
#ifdef FIRE
const vec3 tint = vec3(1.0,.25,.025);
const vec3 core = vec3(1.0,.86,.31);
#else
const vec3 tint = vec3(.06,.48,1.0);
const vec3 core = vec3(.38,1.0,1.0);
#endif
const vec3 hot = vec3(1.0,.995,.91);

#ifndef FIRE
// Interpolate random offsets linearly along the arc to keep the kinks crisp.
float kink(float y, float seed) {
  float n = floor(y);
  return mix(hash(vec2(n,seed)), hash(vec2(n+1.0,seed)), fract(y)) - .5;
}
void arc(float x, float y, float side, float start, float span, float reach, float seed, float power) {
  float v = (y-start)/span;
  if (v < 0.0 || v > 1.0) return;
  float bell = sin(v*3.14159);
  float curve = reach*(.74+.23*sin(v*11.0+seed)) + 28.0*kink(v*9.0,seed) + 12.0*kink(v*24.0,seed+4.1);
  float axis = side * (.67*widthAt(y) + bell*curve);
  float d = abs(x-axis);
  float energy = power * (.46+.54*bell);
  over(vec3(.13,.16,.96), energy*.48*glow(d/13.0));
  over(tint, energy*.9*glow(d/5.3));
  over(core, energy*1.35*glow(d/2.15));
  over(vec3(.97,1.0,1.0), energy*2.6*glow(d/1.08));
  float branch = smoothstep(.31,.64,v);
  float fork = abs(x - axis - side*branch*(28.0+17.0*kink(16.0*v,seed+3.0)));
  float fade = (1.0-smoothstep(.42,.75,v))*power;
  over(tint, fade*.6*glow(fork/3.0));
  over(core, fade*1.6*glow(fork/.88));
}
void storm(float x, float y, float pulse) {
  float strike = stormBeat.w;
  float wave = stormBeat.y * glow((y-stormBeat.x)/42.) * smoothstep(421.,442.,y);
  float beat = phase*4.0/tau;
  float t = fract(beat);
  float seed = floor(beat)*9.0;
  float flash = glow((t-.26)/.12) + .62*glow((t-.49)/.075);
  float flick = .10 + .025*sin(phase*23.0);
  float rush = max(strike, wave*.83);
  if (wave > .002) {
    float filament = abs(x - 4.5*kink(y*.14,seed+4.0) - 2.4*sin(y*.164-phase*13.));
    over(tint,wave*.93*glow(filament/17.));
    over(core,wave*1.42*glow(filament/4.));
    over(hot,wave*2.4*glow(filament/1.18));
  }
  arc(x,y,-1.0,457.0,131.0,36.0,seed+1.0,flick*flash + rush);
  arc(x,y,1.0,476.0,192.0,43.0,seed+4.0,flick*glow((t-.43)/.17) + rush*.92);
  arc(x,y,-1.0,531.0,176.0,42.0,seed+8.0,flick*glow((t-.64)/.18) + rush*.84);
  float s = smoothstep(449.0,497.0,y)*(1.0-smoothstep(685.0,721.0,y));
  s *= .27 + .73*rush;
  float d = abs(x - .86*widthAt(y)*sin(.052*y-phase*3.0) - 10.0*kink(y*.078+2.0*sin(phase*4.0),7.2));
  over(core, s*(.51+pulse)*glow(d/2.5));
  over(vec3(1.0), s*(.74+pulse)*glow(d/.9));
}
#endif

#ifdef FIRE
// Two differently scaled streams rise along the outside of the painted edge.
void burn(float x, float y, float pulse) {
  float side = sign(x);
  // Cross-fade two scrolling samples at the loop boundary.
  float t = fract(phase/tau*2.0);
  float fade = smoothstep(.27,.98,t);
  float rim = abs(x)-widthAt(y);
  float flow = y*.087 + phase*8.0;
  float bend = 5.0*sin(flow + side*2.) + 2.0*sin(y*.15+phase*13.);
  vec2 uv = vec2((rim-bend)*.095, y*.027+5.*t+side*3.);
  vec2 shift = vec2(0.,5.);
  float n = mix(noise(uv),noise(uv-shift),fade);
  n += .48*mix(noise(uv*2.3+n),noise((uv-shift)*2.3+n),fade);
  float fuel = smoothstep(420.,509.,y)*(1.-smoothstep(652.,732.,y));
  float d = rim - bend - 7.0;
  float body = fuel*(.84 + .16*pulse) - abs(d)*.042 + (n-.81)*1.48;
  float mask = smoothstep(-5.,5.,rim) * smoothstep(0.,.46,fuel);
  over(vec3(.96,.11,.01),mask*.51*smoothstep(-.41,.22,body));
  over(tint,mask*.91*smoothstep(.12,.31,body));
  over(vec3(1.,.58,.04),mask*smoothstep(.34,.62,body));
  over(core,mask*smoothstep(.59,.95,body));
  over(hot,mask*.95*smoothstep(.94,1.29,body));
}
#endif

// Sparse flecks drift up from the light, with independent lifetimes per cell.
void sparks(float x, float y, float pulse) {
  vec2 grid = vec2(x-.45*y,y)/vec2(23.,29.);
  grid.y += 10.*phase/tau;
  vec2 cell = floor(grid);
  vec2 p = fract(grid)-.5;
  cell.y = mod(cell.y,10.);
  float k = hash(cell);
  p.x += .32*sin(k*77.+phase*3.);
  p.y += .18*cos(k*32.);
  float a = smoothstep(.33,.83,k)*glow((abs(x)-47.)/29.)
          * smoothstep(409.,483.,y)*(1.-smoothstep(651.,718.,y));
  float d = length(vec2(p.x*23.,p.y*13.));
  over(tint,a*.68*glow(d/3.35));
  over(mix(core,hot,pulse),a*1.6*glow(d/1.09));
}

void main() {
  float y = point.y;
  float x = point.x - spine(y);
  float pulse = pow(.5+.5*cos(.035*(y-494.) - phase*3.),4.);
#ifndef FIRE
  pulse = min(1., .29*pulse + .92*stormBeat.w);
#endif
  float lengthMask = smoothstep(437.,489.,y)*(1.-smoothstep(691.,729.,y));
  float edge = abs(abs(x)-widthAt(y));
  over(tint, (.43+.23*pulse)*lengthMask*glow(edge/31.));
#ifdef FIRE
  burn(x,y,pulse);
#else
  storm(x,y,pulse);
#endif
  over(core,lengthMask*(.45+.37*pulse)*glow(edge/4.));
  over(hot,lengthMask*(.6+.4*pulse)*glow(edge/1.3));
  vec2 gem = point - vec2(240.,514.);
  over(tint,(.51+.31*pulse)*glow(length(gem)/21.));
  over(hot,flare(gem)*(.59+.87*pulse));
#ifndef FIRE
  over(core,stormBeat.w*.54*glow(length(gem)/15.));
  over(hot,stormBeat.w*.95*flare(gem*.59));
#endif
  sparks(x,y,pulse);
  if (light.a < .002) discard;
  gl_FragColor = vec4(light.rgb/light.a,light.a);
}
