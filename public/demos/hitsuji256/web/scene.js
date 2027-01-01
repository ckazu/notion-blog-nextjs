// 編みぐるみの羊を描く。手前の 1 匹は編み目ごとに毛糸の輪を置き、後ろの群れは滑らかな体に編み目の模様を付ける
import * as THREE from 'three';
import { N, M, knit, uses } from './rule.js';
import { sheep, table, COLOR, TURN } from './parts.js';
import { DYES, HILL } from './herd.js';
const G3 = THREE.GLSL3, V3 = (...a) => new THREE.Vector3(...a), f = v => ({ value: v }), rad = Math.PI / 180;
export const hex = h => new THREE.Color(h);                               // three が線形の値に直す
const COMMON = np => /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D tPart, tCell, tPuff; uniform vec4 uPart[${np}]; uniform vec2 uTile; uniform float uFat;
const vec2 NM = vec2(${N}.0, ${M}.0); const float TAU = 6.28318530718;
vec3 ringAt(int p, float r, float a, out vec3 c) {
  float m = uPart[p].y; r = clamp(r, 0.0, m); int j = int(min(floor(r), m - 1.0)); float k = r - float(j), ca = cos(a), sa = sin(a); int y = p * 3;
  c = mix(texelFetch(tPart, ivec2(j, y), 0).xyz, texelFetch(tPart, ivec2(j + 1, y), 0).xyz, k);
  vec3 u = mix(texelFetch(tPart, ivec2(j, y + 1), 0).xyz, texelFetch(tPart, ivec2(j + 1, y + 1), 0).xyz, k), v = mix(texelFetch(tPart, ivec2(j, y + 2), 0).xyz, texelFetch(tPart, ivec2(j + 1, y + 2), 0).xyz, k);
  return u * ca + v * sa;
}
// 模様の表を読む。x: いまの模様、y: 編み直す前の模様
vec2 cellAt(vec2 g, vec2 base) { return texelFetch(tCell, ivec2(base) + ivec2(mod(g.x, NM.x), clamp(g.y, 0.0, NM.y - 1.0)), 0).rg; }
vec2 puffAt(vec2 g, vec2 base) { return textureLod(tPuff, (base + clamp(vec2(mod(g.x, NM.x), g.y), vec2(0.5), NM - 0.5)) / (uTile * NM), 0.0).rg; }
// 部分 p の、目 g.x・段 g.y の位置。色糸の多い所は、糸が重なって少しふくらむ
vec3 surf(int p, vec2 g, vec2 base, float wave) { vec3 c, d = ringAt(p, g.y, g.x / uPart[p].x * TAU + 3.14159265, c); if (p == 0) { vec2 q = puffAt(g, base); float s = mix(q.y, q.x, smoothstep(2.0, -4.0, g.y - wave)); d *= 1.0 + uFat * (s - 0.35) * smoothstep(NM.y, NM.y - 14.0, g.y); } return c + d; }
vec3 frame(int p, vec2 g, vec2 base, float wave, out vec3 e1, out vec3 e2, out vec3 n) {
  vec3 o = surf(p, g, base, wave), c; e1 = surf(p, g + vec2(0.35, 0.0), base, wave) - surf(p, g - vec2(0.35, 0.0), base, wave); e1 /= 0.7; float s = g.y > uPart[p].y - 1.0 ? -1.0 : 1.0; e2 = (surf(p, g + vec2(0.0, 0.7 * s), base, wave) - o) / 0.7 * s; vec3 d = ringAt(p, g.y, g.x / uPart[p].x * TAU + 3.14159265, c); n = cross(e1, e2); float l = length(n); n = l > 1e-9 ? n / l : normalize(d); if (dot(n, d) < 0.0) n = -n; return o; }
`;
const BEND = /* glsl */`uniform vec3 uHill; float slope(float x) { return min(max(0.0, uHill.x - x) / uHill.y, uHill.z); }
vec3 bend(vec3 p) { float s = max(0.0, uHill.x - p.x), a = min(s / uHill.y, uHill.z), e = s - a * uHill.y; if (s <= 0.0) return p; return vec3(uHill.x - uHill.y * sin(a) - e * cos(a) + p.y * sin(a), uHill.y * (1.0 - cos(a)) + e * sin(a) + p.y * cos(a), p.z); }
vec3 lean(vec3 n, float x) { float a = slope(x), c = cos(a), s = sin(a); return vec3(n.x * c + n.y * s, -n.x * s + n.y * c, n.z); }`;
// ---- 眠っている羊のしぐさ。ph は 1 匹ごとの間合い。x: 息（吸うと 1）、y: こっくり（頭が下がると正）、z: 耳、w: しっぽ
const IDLE = /* glsl */`uniform float uTime, uTime0, uIdle; uniform vec2 uView;
vec4 mood(float ph, float t) {
  float T = 3.6 + 0.9 * fract(ph * 7.3), c = fract(t / T + ph), b = smoothstep(0.0, 0.42, c) * (1.0 - smoothstep(0.42, 0.95, c));
  float P = 10.0 + 5.0 * fract(ph * 3.7), d = fract(t / P + ph * 5.1), e = (d - 0.78) * P, n = (0.55 * smoothstep(0.28, 0.42, d) + 0.45 * smoothstep(0.52, 0.70, d)) * (1.0 - smoothstep(0.0, 0.45, e)) - 0.16 * sin(3.14159 * clamp((e - 0.30) / 0.9, 0.0, 1.0));
  float Q = 5.0 + 4.0 * fract(ph * 11.3), a = fract(t / Q + ph * 2.3) * Q, R = 8.0 + 7.0 * fract(ph * 5.9), w = fract(t / R + ph * 8.7) * R;
  return uIdle * vec4(b, 0.17 * n, 0.42 * sin(a * 16.0) * exp(-a * 4.5), 0.42 * sin(w * 14.0) * exp(-w * 2.0)); }
vec2 rot2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
// 部分 p の点（k = 1）か向き（k = 0）を、しぐさに合わせて動かす。足の裏は動かない
vec3 limb(int p, vec3 o, vec4 m, float ph, float t, float k) {
  bool head = p == 2 || (p > 2 && p < 7) || p > 11; const vec2 F = vec2(${Math.cos(TURN).toFixed(5)}, ${Math.sin(TURN).toFixed(5)}); const vec3 V = vec3(0.95, 1.78, 0.0);
  if (p == 3 || p == 5 || p == 11) { vec3 q = texelFetch(tPart, ivec2(0, p * 3), 0).xyz * k; o -= q; if (p == 11) o.xz = rot2(o.xz, m.w); else o.yz = rot2(o.yz, m.z * (p == 3 ? 1.0 : -0.6)); o += q; }
  if (p == 0) o.z *= 1.0 + 0.034 * m.x * (1.0 - smoothstep(0.35, 0.95, o.x)) * k;
  if (p < 7 || p > 10) o.y += 0.040 * m.x * (head ? 0.90 : max(0.0, o.y - 0.9)) * k;
  float w = head ? 1.0 : p == 1 ? smoothstep(1.45, 1.95, o.y) * k : 0.0; if (w > 0.0) { vec3 d = o - V * k; float f = dot(d.xz, F); vec2 q = rot2(vec2(f, d.y), -m.y * w); d.xz += F * (q.x - f); d.y = q.y; o = d + V * k; }
  o.z += uIdle * 0.016 * sin(t * 0.86 + ph * 6.2832) * o.y * k; return o; }
// 1 コマで画面の上を何画素動いたかから、新しい絵を混ぜる強さを決める
float haste(vec4 a, vec4 b) { return min(0.6, 0.35 * length((a.xy / a.w - b.xy / b.w) * uView)); }
`;
const LIGHT = /* glsl */`
uniform sampler2D tSh0, tSh1; uniform mat4 uL0, uL1; uniform vec3 uKeyD, uSkyD, uKeyC, uSkyC, uFloor, uCam, uBg; uniform float uSeed, uSoft, uTexel, uLive; uniform vec2 uMist;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float occ(sampler2D t, mat4 m, vec3 p, float bias, float soft, float rot) { vec4 q = m * vec4(p, 1.0); q.xyz = q.xyz * 0.5 + 0.5; if (any(greaterThan(abs(q.xyz - 0.5), vec3(0.499)))) return 1.0; float s = 0.0; for (int i = 0; i < 6; i++) { float a = rot + float(i) * 2.399963, r = sqrt((float(i) + 0.5) / 6.0) * soft * uTexel; vec2 u = q.xy + vec2(cos(a), sin(a)) * r; s += step(q.z - bias, texture(t, u).r); } return s / 6.0; }
// 毛糸の光。横からの光で縁の毛羽が明るむ
vec3 wool(vec3 al, vec3 n, vec3 sn, vec3 p, float ao, float fuzz) {
  float rot = TAU_ * hash(gl_FragCoord.xy + uSeed * 61.7), k = occ(tSh0, uL0, p + sn * 0.030, 0.0006, uSoft, rot), s = occ(tSh1, uL1, p + sn * 0.035, 0.0010, uSoft * (2.0 + 5.0 * uLive), rot + 1.7); s = mix(s, 0.42 + 0.58 * s, uLive); vec3 v = normalize(uCam - p);
  float nl = max(0.0, (dot(n, uKeyD) + 0.18) / 1.18) * smoothstep(-0.15, 0.25, dot(sn, uKeyD)), ns = mix(max(0.0, (dot(n, uSkyD) + 0.25) / 1.25), 0.40 + 0.34 * n.y, uLive), rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.5) * fuzz;
  vec3 key = uKeyC * k * nl, sky = uSkyC * s * ns * 1.7, up = uFloor * (0.5 - 0.5 * n.y) * 0.55 * 1.0;
  float d = length(uCam - p), fog = smoothstep(uMist.x, uMist.y, d);
  vec3 e = key * mix(1.0, ao, 0.55) + (sky + up) * ao; return mix(al * e * (1.0 + al * 0.25) + mix(al, vec3(0.6), 0.25) * rim * (key * 0.45 + sky * 0.5), uBg, fog);
}`.replace('TAU_', '6.2831853');

// 編み目の外向き（裏側の目を描かないため）
function outward(p, i, j) { const at = (i, j) => { const k = Math.min(p.m - 1, Math.floor(j)), f = j - k, a = i / p.n * 2 * Math.PI + Math.PI, A = p.rows[k], B = p.rows[k + 1], m = (q, c) => A[q][c] + (B[q][c] - A[q][c]) * f; return [0, 1, 2].map(c => m('c', c) + m('u', c) * Math.cos(a) + m('v', c) * Math.sin(a)); }; const o = V3(...at(i, j)), n = V3(...at(i + 0.4, j)).sub(o).cross(V3(...at(i, j + 0.4)).sub(o)).normalize(), k = Math.floor(j); return n.dot(o.sub(V3(...p.rows[k].c))) < 0 ? n.negate().toArray() : n.toArray(); }

// 羊ごとの間合い（0〜1）。隣どうしの番号でも離れるようにする
export const SETTLE = 48;      // 止まってからこのコマ数までは、間引かずに重ねて、影を早くなじませる
const pace = rule => (rule * 0.61803399 + 0.13) % 1;
export class Scene {
  constructor(canvas, { fine = true } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.setPixelRatio(1); this.fine = fine; this.n = 0; this.max = 128; this.loop = 64;
    this.cam = new THREE.PerspectiveCamera(20, 1, 0.5, 400); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.main = new THREE.Scene(); this.cast = new THREE.Scene(); this.lcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    this.parts = sheep(); const t = table(this.parts), tx = new THREE.DataTexture(t.d, t.w, t.h, THREE.RGBAFormat, THREE.FloatType); tx.needsUpdate = true;
    this.u = { tPart: f(tx), uPart: f(this.parts.map(p => new THREE.Vector4(p.n, p.m, p.color, p.cord))), uFat: f(0.13), uYarn: f([hex('#efe5d0'), hex('#2f3a45'), hex('#d8a441'), hex('#2f3a45'), hex('#f3e7cf')]), uL0: f(new THREE.Matrix4()), uL1: f(new THREE.Matrix4()), tSh0: f(null), tSh1: f(null), uKeyD: f(V3(0, 1, 0)), uSkyD: f(V3(0, 1, 0)), uKeyC: f(V3(3.2, 2.95, 2.55)), uSkyC: f(V3(0.62, 0.74, 0.92)), uFloor: f(V3(0.4, 0.4, 0.4)), uCam: f(V3()), uBg: f(hex('#c3d3dc')), uGround: f(hex('#c3d3dc')), uSeed: f(0), uLive: f(0), uMist: f(new THREE.Vector2(60, 200)), uSoft: f(1.5), uTexel: f(1 / 2048), uTime: f(0), uTime0: f(0), uIdle: f(0), uView: f(new THREE.Vector2(1, 1)), uHill: f(V3(HILL.from, HILL.R, HILL.top)), uThick: f(0.235), uShell: f(0), uHair: f(0.55) };
    const S = this.fine ? 3072 : 1536; this.u.uTexel.value = 1 / S; for (const k of [0, 1]) { const s = this['sh' + k] = new THREE.WebGLRenderTarget(S, S, { depthBuffer: true, depthTexture: new THREE.DepthTexture(S, S, THREE.FloatType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.u['tSh' + k].value = s.depthTexture; }
    this.key = { az: 112, el: 46 }; this.box = { c: V3(0, 0, 0), r: 6 }; this.field('#c3d3dc'); this.build(); this.post();
  }
  mat(vert, frag, extra = {}, o = {}) { return new THREE.ShaderMaterial({ glslVersion: G3, vertexShader: COMMON(this.parts.length) + vert, fragmentShader: frag, uniforms: { ...this.u, ...extra }, ...o }); }
  build() {
    // 滑らかな体（群れ・影・手前の羊の芯）
    const pos = [], idx = []; this.parts.forEach((p, k) => { const cu = k === 0 ? 40 : p.cord ? 6 : Math.max(8, Math.round(p.n * 0.5)), cv = k === 0 ? 34 : p.cord ? 14 : Math.max(6, Math.round(p.m * 0.42)), o = pos.length / 3; for (let j = 0; j <= cv; j++) for (let i = 0; i <= cu; i++) pos.push(k, i / cu * p.n, j / cv * p.m); for (let j = 0; j < cv; j++) for (let i = 0; i < cu; i++) { const a = o + j * (cu + 1) + i, b = a + 1, c = a + cu + 1; idx.push(a, c, b, b, c, c + 1); } });
    const body = { p: new THREE.Float32BufferAttribute(pos, 3), i: new THREE.Uint32BufferAttribute(idx, 1) }, geo = n => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', body.p); g.setIndex(body.i); for (const [k, s] of [['aAt', 4], ['aKind', 4], ['aFly', 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s)); g.instanceCount = n; return g; };
    this.herdG = geo(256); this.oneG = geo(1);
    // 編み目（毛糸の輪 1 つ）を、目の数だけ並べる
    const ring = (T, R) => { const q = [], qi = []; for (let a = 0; a <= T; a++) for (let b = 0; b <= R; b++) q.push(a / T, b / R, 0); for (let a = 0; a < T; a++) for (let b = 0; b < R; b++) { const o = a * (R + 1) + b; qi.push(o, o + 1, o + R + 1, o + 1, o + R + 2, o + R + 1); } return [q, qi]; }, [q, qi] = this.fine ? ring(22, 7) : ring(14, 5), [ql, qj] = ring(12, 4);
    const at = [], out = []; this.parts.forEach((p, k) => { if (!p.cord) for (let j = 0; j < p.m; j++) for (let i = 0; i < p.n; i++) { at.push(k, i, j); out.push(...outward(p, i + 0.5, j + 0.5)); } }); const g = this.loopG = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(qi); g.setAttribute('aSt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); g.setAttribute('aOut', new THREE.InstancedBufferAttribute(new Float32Array(out), 3)); g.instanceCount = at.length / 3; const lt = this.liteG = new THREE.InstancedBufferGeometry(); lt.setAttribute('position', new THREE.Float32BufferAttribute(ql, 3)); lt.setIndex(qj); for (const k of ['aSt', 'aOut']) lt.setAttribute(k, g.attributes[k]); lt.instanceCount = g.instanceCount;   // 動いている間は粗い輪で描く
    const place = `${IDLE} ${BEND} vec2 nod(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
      // fly: 高さ・前後の傾き（鼻先が上なら正）・伸び縮み
      vec3 put(vec3 p, vec4 at, vec4 fly) { p.y *= 1.0 + fly.z; p.xz /= sqrt(1.0 + fly.z); p.xy = nod(p.xy - vec2(0.0, 1.1), fly.y) + vec2(0.0, 1.1); float c = cos(at.z), s = sin(at.z); p *= at.w; return bend(vec3(p.x * c + p.z * s + at.x, p.y + fly.x, -p.x * s + p.z * c + at.y)); } vec3 turn(vec3 p, vec4 at, vec4 fly) { p.xy = nod(p.xy, fly.y); float c = cos(at.z), s = sin(at.z); return lean(vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c), at.x); }`;
    const skin = (cast, inset, own) => /* glsl */`${place} in vec4 aAt, aKind, aFly; uniform vec3 uYarn[5]; uniform vec3 uDye[8]; out vec2 vG; out vec3 vP, vN, vSn; flat out vec4 vK; flat out vec2 vB; flat out vec3 vDye; flat out float vW; flat out float vSee; out float vMv;
      void main() { vSee = ${own} ? 1.0 : fract(aKind.z) / 0.9; if (aAt.w <= 0.0 || vSee <= ${cast ? '0.5' : '0.01'}) { gl_Position = vec4(2.0); return; } int p = int(position.x); vec2 g = position.yz; vec3 e1, e2, n, o = frame(p, g, aKind.xy, aKind.w, e1, e2, n); if (${inset} > 0.0 && uPart[p].w < 0.5) o -= n * ${inset}; vec4 m = mood(aFly.w, uTime); vG = g; vP = put(limb(p, o, m, aFly.w, uTime, 1.0), aAt, aFly); vN = turn(limb(p, n, m, aFly.w, uTime, 0.0), aAt, aFly); vSn = vN; vK = uPart[p]; vB = aKind.xy; vW = aKind.w; vDye = uDye[int(aKind.z)]; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); vMv = haste(gl_Position, projectionMatrix * viewMatrix * vec4(put(limb(p, o, mood(aFly.w, uTime0), aFly.w, uTime0, 1.0), aAt, aFly), 1.0)); }`;
    const dye = this.dye = f(DYES.map(hex));
    const flat = /* glsl */`uniform vec3 uYarn[5]; in vec2 vG; in vec3 vP, vN, vSn; flat in vec4 vK; flat in vec2 vB; flat in vec3 vDye; flat in float vW; flat in float vSee; in float vMv; out vec4 o; ${LIGHT}
      void main() { if (vSee < 0.99 && hash(gl_FragCoord.xy + uSeed * 23.1) >= vSee) discard; vec3 n = normalize(vN), sn = n, al; float ao = 1.0; int c = int(vK.z);
        if (vK.w > 0.5) { float tw = sin(vG.x / 6.0 * 6.2831853 * 1.5 + vG.y * 2.6); al = uYarn[c] * (0.86 + 0.14 * abs(tw)); ao = 0.65 + 0.35 * abs(tw); } else { float fx = fract(vG.x) - 0.5, y = vG.y + 0.45 - abs(fx) * 0.95, r = floor(y), fy = fract(y), w = max(fwidth(vG.x), fwidth(vG.y)), far = smoothstep(0.30, 0.8, w); vec2 cl = vec2(floor(vG.x), r);
          if (c == 0) { vec2 q = cellAt(cl, vB); float s = r < vW ? q.x : q.y; al = mix(uYarn[0], vDye, s); } else al = uYarn[c];
          vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 gx = dFdx(vG), gy = dFdy(vG); float det = gx.x * gy.y - gy.x * gx.y; vec3 tu = (dx * gy.y - dy * gx.y) / det, tv = (dy * gx.x - dx * gy.x) / det; tu = normalize(tu); tv = normalize(tv);
          float a = (fy - 0.5) * 2.0, b = (abs(fx) - 0.25) * 4.0, st = 1.0 - far; if (abs(det) > 1e-12) n = normalize(n + st * (tv * a * 0.75 + (tu * sign(fx) * (b * 0.45 - a * 0.5)))); ao = mix(0.80, (1.0 - 0.55 * pow(abs(a), 3.0)) * (1.0 - 0.45 * pow(abs(b), 4.0)), st); al *= mix(1.0, 0.92 + 0.12 * sin((fy * 2.0 + abs(fx) * 9.0) * 6.283), st * 0.6); }
        o = vec4(wool(al, n, sn, vP, ao, 1.0), vMv); }`;
    const sheetU = { tCell: f(null), tPuff: f(null), uTile: f(new THREE.Vector2(16, 16)), uDye: dye }, oneU = { tCell: f(null), tPuff: f(null), tUse: f(null), uTile: f(new THREE.Vector2(1, 1)), uDye: dye }; this.herdU = sheetU; this.oneU = oneU;
    const NOP = 'precision highp float; out vec4 o; void main() { o = vec4(1.0); }', add = (g, m, s) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o); return o; }, FRAG = COMMON(this.parts.length);
    this.herd = add(this.herdG, this.mat(skin(0, '0.0', false), FRAG + flat, sheetU, { side: THREE.DoubleSide }), this.main); this.core = add(this.oneG, this.mat(skin(0, '0.022', true), FRAG + flat, oneU, { side: THREE.DoubleSide }), this.main);
    this.herdS = add(this.herdG, this.mat(skin(1, '0.012', false), NOP, sheetU, { side: THREE.DoubleSide }), this.cast); this.oneS = add(this.oneG, this.mat(skin(1, '0.012', true), NOP, oneU, { side: THREE.DoubleSide }), this.cast);
    // 編み目
    const loop = /* glsl */`${place} in vec3 aSt, aOut; uniform vec4 uAt, uKind, uFly; uniform float uThick, uShell; uniform sampler2D tUse; uniform vec3 uGlow; uniform vec3 uYarn[5], uDye[8]; flat out float vLit; out vec3 vP, vN, vSn, vT; out vec3 vL; flat out vec3 vAl; flat out float vId; out float vMv;
      vec3 cur(float t) { float a = t * TAU; return vec3(t + 0.235 * sin(2.0 * a), -0.98 * cos(a), -0.30 * cos(2.0 * a)); }
      void main() { int p = int(aSt.x); vec3 c0; ringAt(p, aSt.z + 0.5, 0.0, c0); if (dot(turn(aOut, uAt, uFly), normalize(cameraPosition - put(c0, uAt, uFly))) < -0.42) { gl_Position = vec4(2.0); return; }      // 裏側の目は、計算する前に省く
        float t = position.x, w = uKind.w, front = p == 0 ? exp(-pow((aSt.z - w) * 0.45, 2.0)) : 0.0; vec3 c = cur(t), d = cur(t + 0.004) - cur(t - 0.004), e1, e2, n; vec2 g = vec2(aSt.y + c.x, aSt.z + 0.5 + c.y); vec3 o = frame(p, g, uKind.xy, w, e1, e2, n);
        float cw = length(e1), ch = length(e2); vec3 t1 = normalize(d.x * e1 + d.y * e2 + d.z * cw * n), b1 = normalize(cross(t1, n)), b2 = cross(b1, t1); float th = position.y * TAU, rr = uThick * min(cw, ch * 1.25) * (1.0 + 0.25 * front) * (1.0 + uShell); vec3 rn = b1 * cos(th) + b2 * sin(th); 
        o += n * (c.z * cw * (1.0 + 0.6 * front) + cw * 0.10) + rn * rr; vec4 m = mood(uFly.w, uTime); vP = put(limb(p, o, m, uFly.w, uTime, 1.0), uAt, uFly); vN = turn(limb(p, rn, m, uFly.w, uTime, 0.0), uAt, uFly); vSn = turn(limb(p, n, m, uFly.w, uTime, 0.0), uAt, uFly); vT = turn(limb(p, t1, m, uFly.w, uTime, 0.0), uAt, uFly); vL = vec3(t, position.y, c.z / 0.30 * 0.5 + 0.5); vId = aSt.y * 7.0 + aSt.z * 131.0 + aSt.x * 977.0;
        int k = int(uPart[p].z); vec2 q = cellAt(aSt.yz, uKind.xy); vAl = k == 0 ? mix(uYarn[0], uDye[int(uKind.z)], aSt.z < w ? q.x : q.y) : uYarn[k]; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); vMv = haste(gl_Position, projectionMatrix * viewMatrix * vec4(put(limb(p, o, mood(uFly.w, uTime0), uFly.w, uTime0, 1.0), uAt, uFly), 1.0)); vMv = max(vMv, front * 0.35 * abs(q.x - q.y)); vec2 us = texelFetch(tUse, ivec2(aSt.yz), 0).rg * 255.0; float lit = k == 0 && abs((aSt.z < w ? us.x : us.y) - uGlow.x) < 0.5 ? 1.0 : 0.0; vLit = lit * uGlow.y; if (k == 0) vMv = max(vMv, uGlow.z * 0.2); }`;      // 色が替わる編み目も、動いた所として早めに描き直す
    const yarn = /* glsl */`in vec3 vP, vN, vSn, vT, vL; flat in vec3 vAl; flat in float vId; flat in float vLit; in float vMv; uniform float uShell, uHair; out vec4 o; ${LIGHT}
      void main() { vec3 n = normalize(vN), sn = normalize(vSn), t = normalize(vT), rt = normalize(cross(t, n)); float a = vL.y * TAU, len = vL.x * 4.6, ph = a * 1.0 + len * TAU * 0.72, s3 = ph * 1.5; float gr = abs(sin(s3)), hair = hash(floor(vec2(vL.y * 26.0 + len * 9.0, len * 7.0 + vId)));
        if (uShell > 0.0) { float dens = hash(floor(vec2(vL.y * 34.0 + len * 16.0, len * 11.0 + vId * 1.7))); if (dens < 0.80 + 0.16 * step(0.3, uShell) || hash(gl_FragCoord.xy + uSeed * 17.3) > uHair) discard; }
        n = normalize(n + (rt * 0.62 + t * 0.35) * cos(s3) * sign(sin(s3)) * 0.55 + (hair - 0.5) * 0.35 * rt); float ao = mix(0.40, 1.0, smoothstep(0.0, 0.75, vL.z)) * mix(0.55, 1.0, smoothstep(-0.65, 0.55, dot(normalize(vN), sn))) * mix(0.62, 1.0, smoothstep(0.0, 0.42, gr));
        vec3 al = vAl * (0.90 + 0.20 * hair) * (0.95 + 0.1 * hash(vec2(vId, 3.0))); o = vec4(wool(al, n, sn, vP, ao, 1.0) + vLit * (0.35 + 0.65 * ao) * (al * 0.5 + vec3(1.35, 0.78, 0.06)), vMv); }`;      // 押した決まりで編んだ目を光らせる
    this.atU = { uAt: f(new THREE.Vector4(0, 0, 0, 1)), uKind: f(new THREE.Vector4(0, 0, 0, 1e3)), uFly: f(new THREE.Vector4()), uGlow: f(V3(0, 0, 0)) }; this.shells = []; for (const s of this.fine ? [0, 0.22, 0.48] : [0]) this.shells.push(add(g, this.mat(loop, FRAG + yarn, { ...oneU, ...this.atU, uShell: f(s) }, { side: THREE.DoubleSide }), this.main));
    // 地面
    this.ground = add(new THREE.PlaneGeometry(1000, 1000, 500, 1).rotateX(-Math.PI / 2), this.mat(BEND + 'out vec3 vP, vN; void main() { vP = bend(position); vN = lean(vec3(0.0, 1.0, 0.0), position.x); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }', FRAG + /* glsl */`uniform vec3 uGround; in vec3 vP, vN; out vec4 o; ${LIGHT}
      void main() { vec3 n = normalize(vN); vec2 g = vP.xz * 60.0; float h = hash(floor(g)) * 0.5 + hash(floor(g * 0.37 + 9.0)) * 0.5; vec3 al = uGround * (0.95 + 0.10 * h); vec3 c = wool(al, n, n, vP, 1.0, 0.0); o = vec4(c, 0.0); }`), this.main);
  }
  // 256 匹ぶんの模様を 1 枚の表にする。ふくらみは、まわりの目の平均
  static sheet(rules, first, tw) {
    const th = Math.ceil(rules.length / tw), W = tw * N, H = th * M, cell = new Uint8Array(W * H * 2), puff = new Uint8Array(W * H * 2); rules.forEach((r, k) => Scene.write(cell, puff, W, (k % tw) * N, Math.floor(k / tw) * M, knit(r, first), 0)); return { cell, puff, W, H };
  }
  static write(cell, puff, W, x0, y0, g, ch) {
    const R = 4, a = new Float32Array(N * M), b = new Float32Array(N * M); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { let s = 0; for (let d = -R; d <= R; d++) s += g[j * N + (i + d + N) % N]; a[j * N + i] = s / (2 * R + 1); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { let s = 0; for (let d = -R; d <= R; d++) s += a[Math.min(M - 1, Math.max(0, j + d)) * N + i]; b[j * N + i] = s / (2 * R + 1); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const o = ((y0 + j) * W + x0 + i) * 2 + ch; cell[o] = g[j * N + i] * 255; puff[o] = b[j * N + i] * 255; }
  }
  tex(d, W, H, linear) { const t = new THREE.DataTexture(d, W, H, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
  flock(first, list) {
    const s = Scene.sheet([...Array(256).keys()], first, 16); for (const k of ['tCell', 'tPuff']) this.herdU[k].value?.dispose(); this.herdU.tCell.value = this.tex(s.cell, s.W, s.H, false); this.herdU.tPuff.value = this.tex(s.puff, s.W, s.H, true); this.place(list);
  }
  place(list) { const a = this.herdG.attributes.aAt, k = this.herdG.attributes.aKind, y = this.herdG.attributes.aFly; list.forEach((s, i) => { a.setXYZW(i, s.x, s.z, s.yaw, s.scale); y.setXYZW(i, ...(s.fly ?? [0, 0, 0]), pace(s.who ?? s.rule)); k.setXYZW(i, (s.rule % 16) * N, (s.rule >> 4) * M, s.dye + 0.9 * (s.see ?? 1), s.wave); }); a.needsUpdate = k.needsUpdate = y.needsUpdate = true; this.herdG.instanceCount = list.length; this.dirty(); }
  // 手前の羊。g: 新しい模様、old: 編み直す前
  front(g, old, dye, at) { const cell = new Uint8Array(N * M * 2), puff = new Uint8Array(N * M * 2); Scene.write(cell, puff, N, 0, 0, g, 0); Scene.write(cell, puff, N, 0, 0, old ?? new Uint8Array(N * M), 1); const use = new Uint8Array(N * M * 2), a = uses(g); for (let i = 0; i < N * M; i++) { use[i * 2] = a[i]; use[i * 2 + 1] = 255; }      // 光らせるのは新しく編んだ目だけ（前の模様の目まで光ると、混ざって汚れて見える）
    for (const k of ['tCell', 'tPuff', 'tUse']) this.oneU[k].value?.dispose(); this.oneU.tUse.value = this.tex(use, N, M, false); this.oneU.tCell.value = this.tex(cell, N, M, false); this.oneU.tPuff.value = this.tex(puff, N, M, true); this.atU.uKind.value.z = dye; if (at) this.stand(at); this.wave(this.atU.uKind.value.w); }
  // 決まり k で編んだ目を光らせる。on: 強さ、rate: 変わっている途中か（早めに描き直す）
  glow(k, on, rate) { this.atU.uGlow.value.set(k, on, rate); }
  // 手前の羊の立つ所。fly は [高さ, 傾き, 伸び縮み]
  stand(at) { this.atU.uAt.value.set(at.x, at.z, at.yaw, at.scale ?? 1); this.atU.uFly.value.set(...(at.fly ?? [0, 0, 0]), pace(at.who ?? 126)); const a = this.atU.uAt.value, y = this.atU.uFly.value, g = this.oneG.attributes; g.aAt.setXYZW(0, a.x, a.y, a.z, a.w); g.aFly.setXYZW(0, y.x, y.y, y.z, y.w); g.aAt.needsUpdate = g.aFly.needsUpdate = true; this.dirty(); }
  wave(w) { this.atU.uKind.value.w = w; const k = this.atU.uKind.value; this.oneG.attributes.aKind.setXYZW(0, 0, 0, k.z, k.w); this.oneG.attributes.aKind.needsUpdate = true; this.dirty(); }
  post() {
    const VS = 'out vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', m = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ glslVersion: G3, vertexShader: VS, fragmentShader: 'precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; ' + fragmentShader, uniforms, depthTest: false, depthWrite: false, ...o });
    this.acc = m('uniform float w; void main() { o = vec4(min(texture(t, u).rgb, vec3(12.0)), w); }', { t: f(null), w: f(1) }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.mix = m(`uniform sampler2D h; uniform float w, base, keep; uniform vec2 px; void main() { vec4 c = texture(t, u), p = texture(h, u); float k = c.a; for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; k = max(k, texture(t, u + vec2(cos(a), sin(a)) * px * (i % 2 == 0 ? 3.0 : 1.5)).a); } k = max(k, p.a * keep); float j = max(w, min(0.6, base + k)); vec3 q = mix(sqrt(max(p.rgb, vec3(0.0))), sqrt(clamp(c.rgb, vec3(0.0), vec3(4.0))), j); o = vec4(q * q, k); }`, { t: f(null), h: f(null), w: f(0), base: f(0.02), keep: f(0), px: f(new THREE.Vector2()) });
    this.out = m(`uniform float uExp; vec3 pbr(vec3 c) { float x = min(c.r, min(c.g, c.b)), off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off; float p = max(c.r, max(c.g, c.b)), s = 0.76; if (p < s) return c; float d = 1.0 - s, np = 1.0 - d * d / (p + d - s); c *= np / p; return mix(c, vec3(np), 1.0 - 1.0 / (0.15 * (p - np) + 1.0)); }
      void main() { vec3 c = pbr(texture(t, u).rgb * uExp); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); o = vec4(c + (n - 0.5) / 255.0, 1.0); }`, { t: f(null), uExp: f(0.52) });
  }
  // 動きながら重ねる。画素ごとの強さ（a の α）を、まわりと直前から引き継いで、通りすぎた跡も早く消す。明暗の境がちらつかないよう、見た目の明るさに近い値（平方根）で混ぜる
  // idle: しぐさの時刻と強さ
  idle(t, dt, k) { const u = this.u; u.uTime.value = t; u.uTime0.value = t - dt; u.uIdle.value = k; }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.cam); }
  size(W, H) { this.w = W; this.h = H; this.r.setSize(W, H, false); for (const k of ['a', 'b', 'c']) this[k]?.dispose(); this.c = null; this.u.uView.value.set(W / 2, H / 2); const o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.a = new THREE.WebGLRenderTarget(W, H, { ...o, type: THREE.HalfFloatType, depthBuffer: true }); this.b = new THREE.WebGLRenderTarget(W, H, { ...o, type: THREE.FloatType, depthBuffer: false }); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); this.fresh = true; this.dirty(); }
  dirty() { this.n = 0; }
  shadow(k, dir) { const b = this.box, L = this.lcam; L.left = L.bottom = -b.r; L.right = L.top = b.r; L.near = 0.1; L.far = b.r * 5; L.position.copy(b.c).addScaledVector(dir, b.r * 2.5); L.up.set(Math.abs(dir.y) > 0.95 ? 1 : 0, Math.abs(dir.y) > 0.95 ? 0 : 1, 0); L.lookAt(b.c); L.updateProjectionMatrix(); L.updateMatrixWorld(); this.u['uL' + k].value.multiplyMatrices(L.projectionMatrix, L.matrixWorldInverse); this.r.setRenderTarget(this['sh' + k]); this.r.clear(); this.r.render(this.cast, L); }
  draw(blend, idle) {
    if (!this.a || (!blend && !idle && this.n >= this.max)) return false; const i = idle ? this.n % this.loop : this.n, u = this.u, hal = (k, b) => { let q = 1, v = 0; while (k > 0) { q /= b; v += q * (k % b); k = Math.floor(k / b); } return v; }, h = b => hal(i + 1, b);
    const az = this.key.az * rad, el = this.key.el * rad, sp = blend ? 0 : 0.16, D = V3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); D.x += (h(2) - 0.5) * 2 * sp; D.y += (h(3) - 0.5) * sp; D.z += (h(5) - 0.5) * 2 * sp; u.uKeyD.value.copy(D.normalize());
    const q = h(7) * 2 * Math.PI, y = blend ? 0.94 : 0.22 + 0.78 * h(3); u.uCam.value.copy(this.eye); u.uSkyD.value.set(Math.cos(q) * Math.sqrt(1 - y * y), y, Math.sin(q) * Math.sqrt(1 - y * y)); u.uSeed.value = blend ? 0 : i + 1; u.uSoft.value = blend ? 3 : 1.6; u.uLive.value = blend ? 1 : 0; 
    // しぐさの間は、2 枚の影と 2 枚の毛羽を 1 コマおきに替えて、描く量を減らす
    // 動いている間は光の向きが変わらないので、影は視点の動きに合わせて間引いて描く
    const b = this.box, far = this.cast0 ? b.c.distanceTo(this.cast0.c) > 0.6 || b.r !== this.cast0.r : true; if (idle && this.n > SETTLE && this.cast0 === 0) { if (i % 2) this.shadow(0, u.uKeyD.value); else this.shadow(1, u.uSkyD.value); } else if (!blend || far || !this.recast) { this.shadow(0, u.uKeyD.value); this.shadow(1, u.uSkyD.value); this.cast0 = blend ? { c: b.c.clone(), r: b.r } : idle ? 0 : null; this.recast = 24; } else this.recast--;
    this.cam.setViewOffset(this.w, this.h, hal(i % 64 + 1, 2) - 0.5, hal(i % 64 + 1, 3) - 0.5 + (this.off ?? 0) * this.h / 2, this.w, this.h); this.cam.position.copy(this.eye); this.cam.lookAt(this.at); this.cam.updateMatrixWorld();
    if (!blend && this.lens) { const a = h(5) * 2 * Math.PI, r = Math.sqrt(h(7)) * this.lens, X = V3().setFromMatrixColumn(this.cam.matrixWorld, 0), Y = V3().setFromMatrixColumn(this.cam.matrixWorld, 1); this.cam.position.addScaledVector(X, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r); this.cam.lookAt(this.at); this.cam.updateMatrixWorld(); }
    u.uCam.value.copy(this.cam.position); this.shells.forEach((s, k) => s.visible = k === 0 || !blend && (!idle || k === 1 + i % 2)); u.uHair.value = idle ? 1.1 : 0.55; this.shells.forEach((s, k) => s.geometry = blend || idle && k ? this.liteG : this.loopG); this.r.setRenderTarget(this.a); this.r.setClearColor(u.uBg.value, 0); this.r.clear(); this.r.render(this.main, this.cam); this.cam.clearViewOffset();
    if (idle && !this.fresh) {
      this.c ??= new THREE.WebGLRenderTarget(this.w, this.h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.FloatType, depthBuffer: false }); const q = this.mix.uniforms; q.t.value = this.a.texture; q.h.value = this.b.texture; q.w.value = 1 / (this.n + 1); q.keep.value = this.flows ? 0.86 : 0; q.px.value.set(1 / this.w, 1 / this.h); this.pass(this.mix, this.c); [this.b, this.c] = [this.c, this.b]; this.flows = true;
      this.out.uniforms.t.value = this.b.texture; this.pass(this.out, null); this.n++; return true;
    }
    this.flows = false; this.acc.uniforms.t.value = this.a.texture; this.acc.uniforms.w.value = this.fresh ? 1 : blend && i ? Math.max(blend, 1 / (i + 1)) : 1 / (i + 1); this.fresh = false; this.pass(this.acc, this.b); this.out.uniforms.t.value = this.b.texture; this.pass(this.out, null); this.n++; return true;
  }
  // 地面の色。もやの色は、日なたの地面の明るさに合わせる
  field(c) { const g = hex(c), k = this.u.uKeyC.value, s = this.u.uSkyC.value, e = [k.x * 0.76 + s.x * 1.17, k.y * 0.76 + s.y * 1.17, k.z * 0.76 + s.z * 1.17]; this.u.uGround.value.copy(g); this.u.uBg.value.setRGB(...['r', 'g', 'b'].map((q, i) => g[q] * e[i] * (1 + g[q] * 0.25))); }
  hill(h) { this.u.uHill.value.set(h.from, h.R, h.top); this.dirty(); }
  look({ at = [0, 1.2, 0], az = 60, el = 12, dist = 12, fov = 20, lens = 0, mist = [60, 200], off = 0 }) { this.off = off; this.u.uMist.value.set(...mist); const a = az * rad, e = el * rad; this.at = V3(...at); this.eye = V3(at[0] + dist * Math.cos(e) * Math.cos(a), at[1] + dist * Math.sin(e), at[2] + dist * Math.cos(e) * Math.sin(a)); this.cam.fov = fov; this.cam.updateProjectionMatrix(); this.lens = lens; this.dirty(); }
}
