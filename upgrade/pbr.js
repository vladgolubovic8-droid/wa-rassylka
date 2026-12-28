// Физический материал на весь мир: дерево, ткань, металл, штукатурка, кожа считаются прямо в шейдере, без картинок.
import * as T from './lib/three.module.min.js';
// 0 краска, 1 дерево, 2 ткань, 3 металл, 4 глянец, 5 листья, 6 штукатурка, 7 вязка, 8 нейлон, 9 деним, 10 кожа лица, 11 волосы, 12 камень
export const hm = { hMap: { value: null }, hBox: { value: new T.Vector3(16, -1, 6) }, hOn: { value: 0 } };
const VH = `attribute float mt; varying float vMt; varying vec3 vP0; varying vec3 vN0; varying vec3 vPR;\n`;
const FH = `varying float vMt; varying vec3 vP0; varying vec3 vN0; varying vec3 vPR; uniform sampler2D hMap; uniform vec3 hBox; uniform float hOn; uniform float uAO; float mBump = 0.; float mR = .62; float mM = 0.;
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float hAt(vec2 p, float l){ return textureLod(hMap, p / hBox.x + .5, l).r * (hBox.z - hBox.y) + hBox.y; }\n`;
const COL = `{ vec3 an = abs(vN0); vec2 q = an.y > an.x && an.y > an.z ? vP0.xz : an.x > an.z ? vP0.zy : vP0.xy; float fw = clamp(1. - length(fwidth(q)) * 170., 0., 1.); int k = int(vMt + .5);
 if (k == 1) { vec2 w = vec2(q.x * 1.3, q.y * 13.) + vn(q * 2.1) * 1.6; float g = vn(w) * .6 + vn(w * vec2(3., 4.5)) * .4, r = sin((q.y * 9. + vn(q * vec2(.9, 3.)) * 5.) * 3.1) * .5 + .5; diffuseColor.rgb *= mix(.74, 1.12, g) * mix(.9, 1.05, r); diffuseColor.r *= 1.02; mR = .42 + g * .22; mBump = g * .0022; }
 else if (k == 2) { float a = sin(q.x * 520.) * sin(q.y * 520.); float n = vn(q * 7.); diffuseColor.rgb *= .92 + n * .14 + a * .04 * fw; mR = .93; mBump = a * .0003 * fw + n * .003; }
 else if (k == 3) { mR = .27 + vn(q * vec2(4., 90.)) * .12; mM = .92; }
 else if (k == 4) { mR = .2 + vn(q * 9.) * .06; }
 else if (k == 5) { float n = vn(q * 16.) * .6 + vn(q * 41.) * .4; diffuseColor.rgb *= mix(vec3(.55, .66, .5), vec3(1.18, 1.14, .92), n); mR = .7; mBump = n * .03; }
 else if (k == 6) { float n = vn(q * 34.) * .6 + vn(q * 80.) * .4; diffuseColor.rgb *= .955 + n * .07; mR = .92; mBump = n * .0016; }
 else if (k == 7) { float r = sin(q.x * 210.), v = sin(q.y * 330. + sin(q.x * 210.) * 1.4); diffuseColor.rgb *= .88 + .13 * r * fw + .05 * v * fw; mR = .95; mBump = (r * .0022 + v * .0008) * fw; }
 else if (k == 8) { float n = vn(q * 22.) * .6 + vn(q * 55.) * .4; diffuseColor.rgb *= .95 + n * .08; mR = .36 + n * .12; mBump = n * .004; }
 else if (k == 9) { float d = sin((q.x + q.y) * 420.), n = vn(q * vec2(60., 9.)), m = vn(q * 5.); diffuseColor.rgb *= .84 + .1 * d * fw + n * .12 + m * .1; mR = .9; mBump = d * .0006 * fw + n * .0008; }
 else if (k == 10) { float n = vn(q * 90.); diffuseColor.rgb *= .975 + n * .04; mR = .5 + n * .1; mBump = n * .0004; }
 else if (k == 11) { float a = atan(vP0.x, vP0.z + .02), s = smoothstep(.55, .9, an.y), n = mix(vn(vec2(a * 26., vP0.y * 3.)) * .6 + vn(vec2(a * 61., vP0.y * 5.)) * .4, vn(vec2(vP0.x * 60. + vP0.z * 14., vP0.z * 7.)), s); diffuseColor.rgb *= .68 + n * .6; mR = .46 + n * .14; mBump = n * .0016; }
 else if (k == 12) { float n = vn(q * 6.) * .5 + vn(q * 23.) * .5; diffuseColor.rgb *= .85 + n * .24; mR = .8; mBump = n * .003; }
 else { mR = .5 + vn(q * 14.) * .1; } }`;
const NRM = `{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); float bs = 1.; vec3 gr = sign(det) * (dFdx(mBump) * r1 + dFdy(mBump) * r2) * bs; normal = normalize(abs(det) * normal - gr); }`;
const AO = `{ float ao = 1.; if (uAO * hOn > .5) { vec3 n = normalize(vN0); float s = 0.; for (int i = 0; i < 3; i++) { float r = i == 0 ? .14 : i == 1 ? .3 : .62, l = i == 0 ? 2.6 : i == 1 ? 3.7 : 4.8; float h = hAt(vPR.xz + n.xz * r * 1.25, l); s += clamp((h - vPR.y - .015) / (r * 1.5), 0., 1.) * (i == 0 ? .3 : i == 1 ? .32 : .3); } ao = 1. - s * .82; if (n.y < .5) ao *= 1. - .3 * exp(-max(0., vPR.y) * 7.) * step(-.05, vPR.y); }
 reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(1., ao, .55); }`;
export const phys = (o = {}, ao = 0) => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...o }); m.onBeforeCompile = s => { Object.assign(s.uniforms, hm, { uAO: { value: ao } });
  s.vertexShader = VH + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt = mt; vP0 = position; vN0 = normal; vPR = position;');
  s.fragmentShader = FH + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + COL).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * mR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * mM;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NRM).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + AO) }; m.customProgramCacheKey = () => 'phys' + ao; return m };
// что из чего сделано: по цвету и форме предмета
const hsl = {}, tc = new T.Color(); export function kindOf(o) {
  if (o.userData.mt !== undefined) return o.userData.mt; const c = o.material.color, t = o.geometry.type, p = o.geometry.userData; tc.copy(c).getHSL(hsl); const { h, s, l } = hsl, cyl = t === 'CylinderGeometry', sph = t === 'SphereGeometry';
  const L = tc.convertLinearToSRGB().getHSL(hsl).l, sat = hsl.s, hue = hsl.h * 360; if (!cyl && hue > 8 && hue < 42 && sat > .2 && sat < .72 && L > .12 && L < .74 && !sph) return 1; if (sph && hue > 70 && hue < 175 && sat > .2) return 5; if (cyl && sat < .2 && L > .45 && L < .9) return 3; if (p.w && p.w * p.d > 9 && L > .3) return 6; if (p.r >= .05 && sat > .18) return 2; if (p.r >= .08) return 2; if (p.w && Math.max(p.w, p.d) > 1.6 && p.h > .7) return 6; return cyl || sph || L < .22 ? 4 : 0;
}
