attribute vec3 style;
varying vec3 brush;
varying vec2 coord;
uniform float phase;
uniform float energy;
uniform float opening;

void main() {
  brush = style;
  coord = uv;
  vec3 p = position;
  float a = phase + style.z * 6.283185;
  if (style.x > 4.5 && style.x < 6.5) {
    // Feather and leaf centres drift in the updraft. Foreshortening stays in the shader.
    float depth = cos(a);
    p += vec3(18.0 * sin(a) + 7.0 * cos(2.0*a), 34.0 * depth + 12.0 * energy, 22.0 * sin(a)) / 206.0;
    brush.y *= .62 + .38 * depth;
  } else if (style.x == 1.0) {
    float wave = sin(uv.x * 3.14159) * sin(a + uv.x * 5.0);
    p.xy += vec2(.014, .019) * wave;
  }
  // Grow the web from the two fingertips, keeping both ends attached.
  if (style.x > 6.5 || style.x == 2.0) {
    vec2 palm = vec2(130.5, 61.0) / 206.0;
    p.xy = mix(palm, p.xy, opening);
    brush.y *= opening;
    if (style.x > 6.5) brush.x -= 4.;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
