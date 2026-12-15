export const skyVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }
`

export const skyFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uResolution;
uniform vec2 uParallax;
uniform float uTime, uDrift, uFlash, uHorizon;
uniform float sunX, sunY, moonX, moonY, moonLight, moonWaxing, cloud, rain, snow, fog, wind;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0., a = .5;
  mat2 turn = mat2(.8, .6, -.6, .8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = turn * p * 2.03 + 17.; a *= .5; }
  return v;
}
float ridge(float x, float seed) {
  return fbm(vec2(x, seed)) * .75 + .25 * (1. - abs(2. * noise(vec2(x * 1.7, seed + 9.)) - 1.));
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2((vUv.x - .5) * aspect, vUv.y);
  p += uParallax * .012;
  float span = min(aspect * .46, .95);
  float skyHeight = 1. - uHorizon;
  // On tall screens the text spans the width, so the arc is kept beside the temperature
  float tall = 1. - smoothstep(.75, 1., aspect);
  vec2 arc = mix(vec2(span, skyHeight * .86), vec2(aspect * .25, skyHeight * .6), tall);
  float middle = aspect * .21 * tall;
  vec2 sun = vec2(middle + sunX * arc.x, uHorizon + sunY * arc.y);
  vec2 moon = vec2(middle + moonX * arc.x, uHorizon + moonY * arc.y);
  float up = clamp((p.y - uHorizon) / skyHeight, 0., 1.);

  float day = smoothstep(-.12, .3, sunY);
  float dusk = smoothstep(-.28, .0, sunY) * (1. - smoothstep(.05, .42, sunY));
  float cover = smoothstep(.1, 1., cloud);
  float dim = 1. - .5 * max(rain, snow * .4) * cover;

  // Clear sky
  vec3 zenith = mix(vec3(.012, .03, .075), vec3(.055, .25, .56), day);
  vec3 low = mix(vec3(.035, .085, .16), vec3(.42, .68, .88), day);
  vec3 sky = mix(low, zenith, pow(up, .55));
  float towardSun = exp(-2.2 * abs(p.x - sun.x));
  vec3 ember = mix(vec3(.95, .34, .16), vec3(1., .66, .34), smoothstep(-.1, .2, sunY));
  sky = mix(sky, ember, min(1., dusk * 1.25) * exp(-up * 3.2) * (.42 + .58 * towardSun) * (1. - cover * .55));
  sky = mix(sky, vec3(.42, .22, .42), dusk * .35 * smoothstep(.1, .4, up) * (1. - smoothstep(.4, .95, up)));

  // A closed cloud deck hides the blue
  float overcast = smoothstep(.6, .95, cloud);
  vec3 deck = mix(vec3(.05, .07, .105), mix(vec3(.66, .72, .77), vec3(.46, .54, .61), up), day);
  deck = mix(deck, ember * .75, dusk * .4 * towardSun);
  sky = mix(sky, deck, overcast * .94);

  // Stars
  float night = 1. - smoothstep(-.2, .02, sunY);
  vec2 cell = floor(p * 95.);
  float seed = hash(cell);
  vec2 offset = vec2(hash(cell + 3.1), hash(cell + 7.7)) * .7 + .15;
  float star = smoothstep(.11, .0, length(fract(p * 95.) - offset)) * step(.955, seed);
  star *= .55 + .45 * sin(uTime * (1. + seed * 2.) + seed * 90.);
  sky += star * night * (1. - cover) * smoothstep(.0, .25, up) * (.35 + fract(seed * 91.));

  // Moon, lit from the side that matches its phase
  float md = length(p - moon), mr = mix(.042, .03, tall);
  vec2 ml = (p - moon) / mr;
  float limb = sqrt(max(0., 1. - ml.y * ml.y));
  float terminator = limb * (1. - 2. * moonLight);
  float lit = smoothstep(-.08, .08, ml.x * moonWaxing - terminator);
  float disc = smoothstep(mr, mr * .94, md);
  float moonVisible = (1. - day * .85) * (1. - cover * .9);
  sky = mix(sky, vec3(.95, .93, .84) * (.82 + .18 * noise(ml * 3.)), disc * lit * moonVisible);
  sky += vec3(.5, .6, .8) * exp(-md * 9.) * .22 * moonLight * moonVisible * night;

  // Sun
  float sd = length(p - sun);
  vec3 sunColor = mix(vec3(1., .5, .22), vec3(1., .93, .76), smoothstep(0., .45, sunY));
  float sunClear = (1. - cover * .6) * (1. - overcast);
  sky += sunColor * (exp(-sd * 5.) * .38 + exp(-sd * 18.) * .5) * sunClear * smoothstep(-.2, .05, sunY);
  sky = mix(sky, sunColor * 1.25, smoothstep(1.05, .95, sd / mix(.05, .034, tall)) * sunClear);

  // Clouds, on a flat layer seen in perspective
  float depth = 1. / (up * 1.5 + .16);
  vec2 q = vec2(p.x * depth, depth * 1.35) * 1.15 + vec2(-uDrift, uDrift * .12);
  float warp = fbm(q * .9 + 4.);
  float shape = fbm(q + warp * .9);
  float body = smoothstep(.0, .3, shape - mix(.7, .12, cloud));
  float lightSide = fbm(q + warp * .9 + normalize(sun - p + vec2(.0001)) * .16);
  float shade = clamp((shape - lightSide) * 2.6 + .55, 0., 1.);
  vec3 bright = mix(vec3(.1, .14, .22), vec3(.9, .94, .97), day);
  vec3 dark = mix(vec3(.03, .05, .09), vec3(.43, .52, .61), day);
  bright = mix(bright, ember * 1.05, dusk * .62 * (.4 + .6 * towardSun));
  dark = mix(dark, vec3(.3, .18, .27), dusk * .5);
  float gloom = max(rain, cover * .35);
  vec3 cloudColor = mix(dark, bright, shade) * (1. - gloom * .48);
  sky = mix(sky, cloudColor, body * mix(.82, .96, cover) * smoothstep(.0, .12, up));
  sky *= dim;
  sky += vec3(.62, .68, .9) * uFlash * (.25 + body * .75);

  // Hills: each layer nearer is darker and less hidden by haze
  vec3 haze = mix(low * dim, vec3(.55, .62, .68) * mix(.12, 1., day), cover * .5);
  haze = mix(haze, ember * .8, dusk * .4 * towardSun * (1. - cover * .6));
  vec3 color = mix(sky, haze, (fog * .85 + .12) * exp(-up * 5.));
  vec3 near = mix(vec3(.016, .042, .068), vec3(.03, .098, .14), day);
  for (int i = 0; i < 5; i++) {
    float f = float(i) / 4.;
    float scale = mix(1.5, 2.6, f);
    float crest = uHorizon + mix(.075, -.2, f) + (ridge(p.x * scale + uParallax.x * f * .06 + float(i) * 7.3, float(i) * 3.7) - .5) * mix(.2, .13, f);
    float edge = smoothstep(.0, .0025, crest - p.y);
    float air = pow(1. - f, 1.5) * mix(.62, .94, fog);
    vec3 hill = mix(near * mix(1.7, 1., f), haze, air);
    float below = clamp((crest - p.y) / .16, 0., 1.);
    hill = mix(hill, haze, (1. - f) * below * mix(.22, .6, fog));
    hill += uFlash * vec3(.1, .12, .17) * (1. - f);
    color = mix(color, hill, edge);
  }
  color = mix(color, vec3(.027, .075, .122), smoothstep(uHorizon - .06, uHorizon - .32, p.y) * .85);

  // Keeps the light text readable over bright skies
  float scrim = smoothstep(.95, .0, vUv.x) * smoothstep(uHorizon - .1, uHorizon + .25, vUv.y);
  color *= 1. - scrim * .34 * max(day, dusk);
  color += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 160.;
  gl_FragColor = vec4(color, 1.);
}
`

export const fallVertex = /* glsl */ `
attribute vec4 aSeed;
attribute float aEnd;
uniform float uTime, uAmount, uWind, uSpeed, uLength, uSway, uPointSize;
varying float vAlpha;
const vec3 BOX = vec3(16., 11., 12.);
void main() {
  float speed = uSpeed * (.75 + aSeed.w * .5);
  float fall = fract(aSeed.y - uTime * speed / BOX.y);
  vec3 p;
  p.y = (fall - .5) * BOX.y;
  p.x = (fract(aSeed.x + uWind * (1. - fall) * .35) - .5) * BOX.x;
  p.x += sin(uTime * .9 + aSeed.w * 40.) * uSway;
  p.z = -aSeed.z * BOX.z;
  p.xy += vec2(-uWind * .35, 1.) * aEnd * uLength;
  vec4 view = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * view;
  gl_PointSize = uPointSize / -view.z;
  float near = 1. - aSeed.z;
  vAlpha = step(aSeed.w, uAmount) * mix(.14, .5, near) * (1. - aEnd * .85);
}
`

export const fallFragment = /* glsl */ `
precision mediump float;
uniform vec3 uColor;
uniform float uRound;
varying float vAlpha;
void main() {
  float shape = uRound > .5 ? smoothstep(.5, .1, length(gl_PointCoord - .5)) : 1.;
  gl_FragColor = vec4(uColor, vAlpha * shape);
}
`
