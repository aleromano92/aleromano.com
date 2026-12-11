import { CRITICAL_IMPACT, HORIZON, INNERMOST_STABLE_ORBIT, PHOTON_SPHERE, discFlux } from './spacetime';

const BRIGHTEST_ORBIT = (49 / 36) * INNERMOST_STABLE_ORBIT;
const DISC_REACH = 21;

function literal(value: number): string {
  return value.toExponential(9);
}

const DEVELOPED = `
const float GLARE = 0.09;

vec3 developed(vec3 light) {
  vec3 mapped = 1.0 - exp(-max(light, 0.0) * uExposure);
  return pow(uVoid + mapped * (1.0 - uVoid), vec3(1.0 / 2.2));
}
`;

export const CORNER_VERTEX = `#version 300 es
in vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}
`;

export const SPACE_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uHole;
uniform float uFocal;
uniform float uCamera;
uniform vec2 uLatitude;
uniform vec2 uRoll;
uniform float uTime;
uniform float uSkyTurn;
uniform float uFlare;
uniform float uExposure;
uniform float uDirect;
uniform float uPoint;
uniform int uSteps;
uniform vec3 uVoid;
uniform vec3 uHot;
uniform vec3 uBody;
uniform vec3 uEdge;
uniform vec3 uHaze;
uniform vec3 uStar;

out vec4 shade;

const float TURN = 6.283185307179586;
const float HORIZON = ${literal(HORIZON)};
const float PHOTON_SPHERE = ${literal(PHOTON_SPHERE)};
const float CRITICAL = ${literal(CRITICAL_IMPACT)};
const float DISC_INNER = ${literal(INNERMOST_STABLE_ORBIT)};
const float DISC_OUTER = ${literal(DISC_REACH)};
const float FLUX_PEAK = ${literal(discFlux(BRIGHTEST_ORBIT))};
const float WIND_PERIOD = 180.0;
const float BEAMING = 3.0;
const float STAR_SIZE = 1.1e-7;
const float RING_BAND = 4.0;
const float RESOLVED = 0.012;
const float FAINTEST = 1e-12;
const float BRIGHTEST = 64.0;
const int MOST_STEPS = 220;
const int RING_SAMPLES = 8;

${DEVELOPED}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 hash3(vec3 p) {
  vec3 q = fract(p * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yxx) * q.zyx);
}

float ringNoise(vec2 p, float around) {
  vec2 cell = floor(p);
  vec2 f = p - cell;
  f = f * f * (3.0 - 2.0 * f);
  float west = mod(cell.x, around);
  float east = mod(cell.x + 1.0, around);
  float low = mix(hash(vec2(west, cell.y)), hash(vec2(east, cell.y)), f.x);
  float high = mix(hash(vec2(west, cell.y + 1.0)), hash(vec2(east, cell.y + 1.0)), f.x);
  return mix(low, high, f.y);
}

float resolved(float cells) {
  return smoothstep(1.4, 0.5, cells);
}

float streaks(float radius, float turn, float seed, float foot) {
  float coarse = mix(0.5, ringNoise(vec2(turn * 5.0, radius * 0.55 + seed), 5.0), resolved(foot * 0.55));
  float middle = mix(0.5, ringNoise(vec2(turn * 13.0 + coarse * 1.5, radius * 1.9 + seed), 13.0), resolved(foot * 1.9));
  float fine = mix(0.5, ringNoise(vec2(turn * 34.0 + middle * 2.0, radius * 5.3 + seed), 34.0), resolved(foot * 5.3));
  return coarse * 0.4 + middle * 0.38 + fine * 0.22;
}

float flowing(float radius, float angle, float rate, float foot) {
  float cycle = uTime / WIND_PERIOD;
  float first = fract(cycle);
  float second = fract(cycle + 0.5);
  float early = streaks(radius, (angle + rate * first * WIND_PERIOD) / TURN, floor(cycle) * 7.31, foot);
  float late = streaks(radius, (angle + rate * second * WIND_PERIOD) / TURN, floor(cycle + 0.5) * 7.31 + 3.7, foot);
  return mix(late, early, 1.0 - abs(2.0 * first - 1.0));
}

vec3 ramp(float heat) {
  vec3 cool = mix(uHaze, uEdge, smoothstep(0.38, 0.62, heat));
  vec3 warm = mix(cool, uBody, smoothstep(0.58, 0.86, heat));
  return mix(warm, uHot, smoothstep(0.86, 1.22, heat));
}

vec4 disc(vec3 hit, float radius, float axial, float foot) {
  float rate = pow(radius, -1.5);
  float shift = sqrt(1.0 - PHOTON_SPHERE / radius) / ((1.0 - rate * axial) * sqrt(1.0 - HORIZON / uCamera));
  float flux = max(0.0, 1.0 - sqrt(DISC_INNER / radius)) / (radius * radius * radius * FLUX_PEAK);
  float grain = flowing(radius, atan(hit.z, hit.x), rate, foot);
  float rim = smoothstep(DISC_INNER, DISC_INNER + max(0.7, 2.0 * foot), radius);
  float body = smoothstep(DISC_OUTER, DISC_OUTER * 0.5, radius) * rim;
  float density = body * (0.18 + 2.4 * grain * grain * grain);
  float heat = pow(flux, 0.25) * shift;
  float power = pow(flux, 0.8) * pow(shift, BEAMING) * (1.0 + uFlare);
  return vec4(ramp(heat) * power * density * 2.6, clamp(density * 1.3, 0.0, 1.0));
}

float cloud(vec3 p) {
  vec3 cell = floor(p);
  vec3 f = p - cell;
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(hash3(cell).x, hash3(cell + vec3(1.0, 0.0, 0.0)).x, f.x);
  float b = mix(hash3(cell + vec3(0.0, 1.0, 0.0)).x, hash3(cell + vec3(1.0, 1.0, 0.0)).x, f.x);
  float c = mix(hash3(cell + vec3(0.0, 0.0, 1.0)).x, hash3(cell + vec3(1.0, 0.0, 1.0)).x, f.x);
  float d = mix(hash3(cell + vec3(0.0, 1.0, 1.0)).x, hash3(cell + vec3(1.0, 1.0, 1.0)).x, f.x);
  return mix(mix(a, b, f.y), mix(c, d, f.y), f.z);
}

vec3 starLayer(vec3 dir, vec2 across, vec2 down, vec3 east, vec3 north, float cells, float seed, float rarity) {
  vec3 a = abs(dir);
  vec2 uv;
  float face;
  if (a.x >= a.y && a.x >= a.z) {
    uv = dir.yz / a.x;
    face = dir.x > 0.0 ? 0.0 : 1.0;
  } else if (a.y >= a.z) {
    uv = dir.zx / a.y;
    face = dir.y > 0.0 ? 2.0 : 3.0;
  } else {
    uv = dir.xy / a.z;
    face = dir.z > 0.0 ? 4.0 : 5.0;
  }
  vec2 grid = (uv * 0.5 + 0.5) * cells;
  vec2 cell = min(floor(grid), cells - 1.0);
  vec3 chance = hash3(vec3(cell, face * 7.0 + seed));
  vec2 centre = (cell + 0.2 + 0.6 * chance.xy) / cells * 2.0 - 1.0;
  float side = mod(face, 2.0) < 0.5 ? 1.0 : -1.0;
  vec3 at = face < 2.0 ? vec3(side, centre) : face < 4.0 ? vec3(centre.y, side, centre.x) : vec3(centre, side);
  vec3 gap = dir - normalize(at);
  vec2 apart = vec2(dot(gap, east), dot(gap, north));
  float size = STAR_SIZE * (0.6 + 0.8 * chance.z);
  float sheared = across.x * down.y - across.y * down.x;
  float spread = size * size + size * uPoint * (dot(across, across) + dot(down, down)) + uPoint * uPoint * sheared * sheared;
  float offAcross = across.x * apart.y - across.y * apart.x;
  float offDown = down.x * apart.y - down.y * apart.x;
  float away = (size * dot(apart, apart) + uPoint * (offAcross * offAcross + offDown * offDown)) / spread;
  float bright = pow(max(0.0, (chance.z - rarity) / (1.0 - rarity)), 6.0);
  vec3 tint = mix(mix(uHot, uStar, smoothstep(0.0, 0.5, chance.x)), uEdge, 0.6 * smoothstep(0.7, 1.0, chance.x));
  return tint * (bright * size * inversesqrt(spread) * exp(-0.5 * away));
}

vec3 sky(vec3 heading, vec3 across, vec3 down) {
  float c = cos(uSkyTurn);
  float s = sin(uSkyTurn);
  mat3 turn = mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
  vec3 dir = turn * heading;
  vec3 east = normalize(cross(dir, abs(dir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 north = cross(dir, east);
  vec2 right = vec2(dot(turn * across, east), dot(turn * across, north));
  vec2 below = vec2(dot(turn * down, east), dot(turn * down, north));
  vec3 stars = starLayer(dir, right, below, east, north, 26.0, 11.0, 0.3) * 11.0;
  stars += starLayer(dir, right, below, east, north, 60.0, 47.0, 0.25) * 4.5;
  vec3 lane = normalize(vec3(0.35, 0.9, 0.28));
  float lean = dot(dir, lane) * 2.6;
  float band = exp(-lean * lean);
  if (band < 0.01) return stars;
  float dust = cloud(dir * 2.1 + 3.0) * 0.55 + cloud(dir * 5.3) * 0.3 + cloud(dir * 12.7) * 0.15;
  return stars + (uHaze * 0.8 + uEdge * 0.1) * band * dust * dust * 0.05;
}

struct Ray {
  vec3 light;
  float through;
  vec3 heading;
  float impact;
};

Ray march(vec2 pixel) {
  vec2 q = (pixel - uHole) / uFocal;
  q = vec2(q.x * uRoll.y + q.y * uRoll.x, q.y * uRoll.y - q.x * uRoll.x);
  vec3 toCamera = vec3(0.0, uLatitude.x, uLatitude.y);
  vec3 up = vec3(0.0, uLatitude.y, -uLatitude.x);
  vec3 local = normalize(vec3(q.x, 0.0, 0.0) + q.y * up - toCamera);
  float lapse = sqrt(1.0 - HORIZON / uCamera);
  vec3 velocity = normalize(local + (lapse - 1.0) * dot(local, toCamera) * toCamera);
  vec3 eye = uCamera * toCamera;
  vec3 position = eye;
  vec3 spin = cross(position, velocity);
  float h2 = max(dot(spin, spin), FAINTEST);
  float impact = inversesqrt(1.0 / h2 - 2.0 / (uCamera * uCamera * uCamera));
  float axial = -spin.y * impact * inversesqrt(h2);
  float far2 = (uCamera + 6.0) * (uCamera + 6.0);

  vec3 light = vec3(0.0);
  float through = 1.0;
  float coarser = 1.0;
  bool escaped = false;
  float r2 = dot(position, position);
  vec3 pull = -3.0 * h2 * position / (r2 * r2 * sqrt(r2));
  for (int index = 0; index < MOST_STEPS; index++) {
    if (index >= uSteps) break;
    float pace = sqrt(r2) * mix(0.085, 0.2, smoothstep(8.0, 40.0, sqrt(r2)));
    vec3 next = position + velocity * pace + 0.5 * pull * pace * pace;
    float n2 = dot(next, next);
    vec3 nextPull = -3.0 * h2 * next / (n2 * n2 * sqrt(n2));
    vec3 nextVelocity = velocity + 0.5 * (pull + nextPull) * pace;
    if (position.y * next.y < 0.0 && through > 0.01) {
      vec3 hit = mix(position, next, position.y / (position.y - next.y));
      float radius = length(hit.xz);
      if (radius > DISC_INNER && radius < DISC_OUTER) {
        vec3 along = normalize(velocity);
        float slant = abs(dot(along.xz, hit.xz)) / (radius * max(abs(along.y), 0.03));
        float foot = coarser * length(hit - eye) * max(1.0, slant) / uFocal;
        vec4 gas = disc(hit, radius, axial, foot);
        light += through * gas.rgb;
        through *= 1.0 - gas.a;
        coarser *= 2.5;
      }
    }
    position = next;
    velocity = nextVelocity;
    pull = nextPull;
    r2 = n2;
    if (r2 < HORIZON * HORIZON) break;
    if (r2 > far2 && dot(position, velocity) > 0.0) {
      escaped = true;
      break;
    }
  }
  return Ray(light, escaped ? through : 0.0, normalize(velocity), impact);
}

void main() {
  Ray centre = march(gl_FragCoord.xy);
  vec3 across = dFdx(centre.heading);
  vec3 down = dFdy(centre.heading);
  float spread = fwidth(centre.impact);
  vec3 light = centre.light;
  float through = centre.through;
  if (spread > RESOLVED && abs(centre.impact - CRITICAL) < RING_BAND * spread) {
    vec2 outward = normalize(gl_FragCoord.xy - uHole);
    light = vec3(0.0);
    through = 0.0;
    for (int index = 0; index < RING_SAMPLES; index++) {
      Ray extra = march(gl_FragCoord.xy + outward * ((float(index) + 0.5) / float(RING_SAMPLES) - 0.5));
      light += extra.light / float(RING_SAMPLES);
      through += extra.through / float(RING_SAMPLES);
    }
  }
  if (centre.through > 0.0) light += through * sky(centre.heading, across, down);
  light = clamp(light, 0.0, BRIGHTEST);
  shade = vec4(uDirect > 0.5 ? developed(light) : light, 1.0);
}
`;

export const GLARE_FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uScene;
uniform vec2 uTexel;
uniform float uSpan;
uniform float uExposure;
uniform vec3 uVoid;

out vec4 shade;

${DEVELOPED}
vec3 halo(vec2 at, float level) {
  float lod = max(0.0, level + uSpan);
  vec2 reach = uTexel * exp2(lod) * 0.5;
  vec3 sum = textureLod(uScene, at + reach, lod).rgb + textureLod(uScene, at - reach, lod).rgb;
  sum += textureLod(uScene, at + vec2(reach.x, -reach.y), lod).rgb + textureLod(uScene, at + vec2(-reach.x, reach.y), lod).rgb;
  return sum * 0.25;
}

void main() {
  vec2 at = gl_FragCoord.xy * uTexel;
  vec3 light = textureLod(uScene, at, 0.0).rgb;
  vec3 glare = halo(at, 2.0) * 0.5 + halo(at, 4.0) * 0.35 + halo(at, 6.0) * 0.15;
  shade = vec4(developed(mix(light, glare, GLARE)), 1.0);
}
`;

export const DEBRIS_VERTEX = `#version 300 es
in vec2 spot;
in vec2 texel;
in float shift;

uniform vec2 uHole;
uniform vec2 uView;

out vec2 vTexel;
out float vShift;

void main() {
  vec2 at = (uHole + spot) / uView;
  vTexel = texel;
  vShift = shift;
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
}
`;

export const DEBRIS_FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uAtlas;
uniform vec3 uBurn;
uniform vec3 uHot;

in vec2 vTexel;
in float vShift;

out vec4 shade;

void main() {
  vec4 ink = texture(uAtlas, vTexel);
  float gain = min(pow(max(vShift, 0.0), 3.0), 3.5);
  vec3 cold = ink.rgb * mix(uBurn, vec3(1.0), smoothstep(0.25, 0.95, vShift));
  vec3 lit = mix(cold, ink.a * uHot, 0.55 * smoothstep(1.1, 1.8, vShift));
  shade = vec4(lit * gain, ink.a * min(gain, 1.0));
}
`;
