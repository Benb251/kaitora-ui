uniform vec3 tint;
uniform vec3 core;
uniform float energy;
uniform float phase;
varying vec3 brush;
varying vec2 coord;
const float tau = 6.2831853;
const vec3 white = vec3(1., .995, .94);
float bell(float x) { return exp(-x*x); }
vec4 light = vec4(0.);
void over(vec3 color, float a) {
  light = mix(light, vec4(color, 1.), clamp(a, 0., 1.));
}

void ribbon(float mode, float time) {
  float u = coord.x;
  float d = abs(coord.y);
  float width = max(.045, fwidth(coord.y) * .55);
  float ends = smoothstep(0., .1, min(u, 1.-u));
  float travel = fract(time/tau * 2.) * 1.5 - .25;
  float pulse = bell((u - travel) / .124);
  float power = (.25 + .65*energy + .49*pulse) * ends;
  if (mode == 1.) power *= .52 + .48*sin(time + u*5.1);
  if (mode == 2.) power = (.14 + power) * (.78 + .22*cos(time + u*3.));
  over(tint, power * .70 * bell(d/.51));
  over(core, power * .88 * bell(d/(width+.12)));
  over(white, power * (.84 + .8*pulse) * bell(d/width));
  over(white, ends*pulse * bell(d/.25));
}

void star(bool gem, float time) {
  vec2 p = coord;
  float r = length(p);
  float flash = pow(.5+.5*cos(3.*time), 4.);
  float power = .30 + .54*energy + .34*flash;
  if (gem) {
    over(tint, bell(r/.56)*(.35+.58*energy));
    over(core, bell(r/.238)*.92);
    over(white, bell(r/.128)*(.55+.45*energy));
  } else {
    over(tint, bell(r/.5)*power);
  }
  float spike = bell(p.x/.037)*bell(p.y/.53) + bell(p.y/.033)*bell(p.x/.37);
  over(core, power*bell(r/.21));
  over(white, power*(1.7*spike + 1.5*bell(r/.1)));
}

void plume(bool leaf, float time) {
  float angle = .82 * sin(time) + (leaf ? .9 : -.54);
  vec2 p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * coord;
  float h = p.y;
  float x = p.x + .27*h*h;
  float span = max(0., 1. - pow(abs(h/.84), 1.8));
  float width = span * (leaf ? .4 : .275) * (.82+.18*sin(time*2.));
  float shaft = bell(x/.04) * (1. - smoothstep(.56, .96, abs(h)));
  float vane = (1. - smoothstep(width-.04, width+.04, abs(x))) * smoothstep(0., .1, span);
  float strand = smoothstep(.12,.22,fract((h + abs(x)*1.33)*6.));
  over(tint, bell(x/.36)*span*.58);
  over(mix(tint,core, .52 + .45*h), vane*(leaf ? .95 : .56 + .39*strand));
  over(white, shaft);
}

void main() {
  float t = phase + brush.z*tau;
  if (brush.x < 2.5) ribbon(brush.x, t);
  else if (brush.x < 4.5) star(brush.x > 3.5, t);
  else plume(brush.x > 5.5, t);
  if (light.a < .002) discard;
  gl_FragColor = vec4(light.rgb / light.a, min(1., light.a*brush.y));
}
