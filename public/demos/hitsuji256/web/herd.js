// 群れの並べ方と、羊ごとの糸の色
import { knit, family, year, N, M } from './rule.js';
export const DYES = ['#22456c', '#1f6f78', '#3b6a45', '#2b2c33', '#5a4378', '#b5392b', '#cf9226', '#7d4a2a'];   // 藍・浅葱・松葉・墨・紫・茜・刈安・桑茶
// 同じ家族（鏡写し・2 色の入れ替え）の羊は、同じ色で染める。1 段ごとの細かい縞は遠目に混ざって見えるので、寒色にする
let memo; export function dyeOf(rule, first) {
  memo ??= new Map(); const key = first.join(''); if (!memo.has(key)) { const m = new Map(); let a = 0, b = 0; for (let r = 0; r < 256; r++) { const f = family(r); if (m.has(f)) continue; let d = 0; for (const q of new Set([f])) { const g = knit(q, first); let e = 0, c = 0; for (let i = N; i < N * M; i++) { e += g[i] !== g[i - N]; c += g[i] !== g[i - 1]; } d = Math.max(e, c); } m.set(f, d / (N * (M - 1)) > 0.42 ? [0, 1, 2, 4, 3][a++ % 5] : [5, 0, 6, 1, 5, 2, 7, 3][b++ % 8]); } memo.set(key, m); }
  return memo.get(key).get(family(rule));
}
// 羊がいま着ている糸の色（of）と、眠っているしぐさの間合いのもとになる番号（who）。ふだんは自分の番号のもの。カードで編み直した羊は、模様が替わるだけで同じ 1 匹なので、色も間合いも引き継ぐ（carry）。編み直される前の番号の羊は、自分のものに戻る
export function yarns(first) { const worn = new Map(), of = r => worn.get(r)?.[0] ?? dyeOf(r, first), who = r => worn.get(r)?.[1] ?? r; return { of, who, carry(from, to) { const d = of(from), w = who(from); worn.delete(from); w === to ? worn.delete(to) : worn.set(to, [d, w]); } }; }
const rnd = k => { const v = Math.sin(k * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
// 1 枚の絵では、奥へ行くほど地面をせり上げる（丘）。x が from より奥を半径 R の弧で曲げ、top（ラジアン）まで傾いたら、あとは真っすぐ
export const HILL = { from: -2.5, R: 24, top: 0.74 };
export function bend([x, y, z], h = HILL) { const s = Math.max(0, h.from - x), a = Math.min(s / h.R, h.top), e = s - a * h.R; if (!s) return [x, y, z]; return [h.from - h.R * Math.sin(a) - e * Math.cos(a) + y * Math.sin(a), h.R * (1 - Math.cos(a)) + e * Math.sin(a) + y * Math.cos(a), z]; }
export function view({ eye, at, fov, aspect }) { const f = at.map((v, i) => v - eye[i]), l = Math.hypot(...f), d = f.map(v => v / l), ty = Math.tan(fov * Math.PI / 360), r = Math.hypot(d[0], d[2]), up = [-d[0] * d[1] / r, r, -d[2] * d[1] / r], rt = [-d[2] / r, 0, d[0] / r], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { half: ty * aspect, ray: (x, y) => d.map((v, i) => v + rt[i] * x * ty * aspect + up[i] * y * ty), see: p => { const q = p.map((v, i) => v - eye[i]), z = dot(q, d); return [dot(q, rt) / (z * ty * aspect), dot(q, up) / (z * ty), z]; } }; }
export const eyeOf = ({ at, az = 0, el, dist }) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [at[0] + dist * Math.cos(e) * Math.cos(a), at[1] + dist * Math.sin(e), at[2] + dist * Math.cos(e) * Math.sin(a)]; };
export const CARD = { asp: 0.6757, el: 17.6, dist: 23.35, fov: 53.6, at: [-4.37, 7.96, 0], hill: { from: -3.15, R: 58.5, top: 0.88 }, x0: -4.59, top: 0.885 };   // はがき比の 1 枚
// 1 枚の絵の並べ方。視野の広がりに合わせて列を増やし、256 匹すべてが画面に入るように並べる。いちばん奥の列が画面の上端 top に来るように、間隔を決める
export function herd(cam, { x0 = -4, skip = -1, edge = 0.93, top = 0.90, hill = HILL, row = 0.95, wide = 1.28 } = {}) {
  const { see, half: t } = view(cam), at = cam.at;
  const lay = g => { const L = []; let x = x0, k = 0, y = 0; for (let j = 0; k < 256 && j < 90; j++, x -= g * row) { const [, sy, z] = see(bend([x, 0, 0], hill)), full = Math.max(g, z * t * edge - 1.45), half = full * (1 - 0.17 * rnd(j * 3 + 5) * Math.min(1, j / 2)), off = (full - half) * (rnd(j * 7 + 2) * 2 - 1) * 0.9, n = Math.max(1, Math.floor(2 * half / (g * wide) + 0.5)), c = Math.min(n, 256 - k); y = sy; for (let i = 0; i < c; i++, k++) L.push([x, off + (n > 1 ? (i - (c - 1) / 2) * (2 * half / (n - 0.5)) + (j % 2 ? 0.25 : -0.25) * g : 0), j]); } return [L, k < 256 ? 9 : y]; };
  let a = 0.8, b = 6; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; lay(m)[1] < top ? a = m : b = m; } const gap = a, L = lay(gap)[0], j = Math.min(0.6, gap * 0.15);
  return L.map(([x, z], i) => { const r = i * 157 % 256; return { rule: r, x: x + (rnd(r) - 0.5) * j * 2, z: at[2] + 0.12 + z + (rnd(r + 500) - 0.5) * j, yaw: 1.02 + 0.50 * (rnd(r + 77) - 0.5), scale: r === skip ? 0 : 0.94 + 0.12 * rnd(r + 31), gap }; });
}

// ---- ページの並べ方。平らな雪原で、中央の 1 匹を 255 匹が囲む。どこから見ても横腹の模様が見えるよう、体は中央に対して横向き。左右どちらを向くかと傾きはばらけさせ、中央を見つめないようにする
export const FLAT = { from: -2.5, R: 24, top: 0 }, RING = 7.4;                          // RING: 中央の空き地の半径
const FEET = [[-0.85, 0.94], [0.1, 0.96], [1.05, 0.84]];                              // 羊を上から見た形を、前後 3 つの円で表す
export const feet = a => FEET.map(([d, r]) => [a.x + Math.cos(a.yaw) * d * a.scale, a.z - Math.sin(a.yaw) * d * a.scale, r * a.scale]);
// 席の順（中央に近い順）。空き地のまわりには、模様のはっきりした羊を、同じ色が続かないように置く
function order() {
  const first = year(2027), all = Array.from({ length: 256 }, (_, i) => i * 157 % 256), near = [], pool = all.filter(r => { const g = knit(r, first); let c = 0, e = 0; for (let i = N; i < N * M; i++) { c += g[i]; e += (g[i] !== g[i - N]) + (g[i] !== g[i - 1]); } c /= N * (M - 1); e /= 2 * N * (M - 1); return c > 0.15 && c < 0.85 && e > 0.10 && e < 0.62; });
  while (near.length < 44 && pool.length) { const last = near.slice(-3).map(r => dyeOf(r, first)), k = Math.max(0, pool.findIndex(r => !last.includes(dyeOf(r, first)))); near.push(...pool.splice(k, 1)); } const used = new Set(near); return [...near, ...all.filter(r => !used.has(r))];
}
let seats; export function meadow() {
  if (seats) return seats; const L = [], who = order(); for (let i = 0; i < 256; i++) { const r = Math.sqrt(RING * RING + (i + 0.5) * 9.4 / Math.PI), t = i * 2.399963 + Math.PI; L.push({ rule: who[i], x: r * Math.cos(t), z: r * Math.sin(t), yaw: 0, scale: 0.94 + 0.12 * rnd(i + 31), lean: (rnd(i + 400) < 0.62 ? 1 : -1) * (1.62 + 1.0 * (rnd(i + 77) - 0.5)) }); }
  // 重なった羊どうしを押し離し、少しずつ中央へ寄せる
  const face = a => a.yaw = a.lean - (Math.atan2(a.z, a.x) + Math.PI); L.forEach(face);
  const F = new Float64Array(256 * 9), D = new Float64Array(512); let near = []; for (let n = 0; n < 300; n++) {
    if (n % 12 === 0) { near = []; for (let i = 0; i < 256; i++) for (let j = i + 1; j < 256; j++) if (Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) < 5) near.push([i, j]); }
    L.forEach((a, i) => { const c = Math.cos(a.yaw) * a.scale, s = Math.sin(a.yaw) * a.scale; for (let k = 0; k < 3; k++) { const o = i * 9 + k * 3; F[o] = a.x + c * FEET[k][0]; F[o + 1] = a.z - s * FEET[k][0]; F[o + 2] = FEET[k][1] * a.scale + 0.03; } }); D.fill(0);
    for (const [i, j] of near) for (let a = i * 9; a < i * 9 + 9; a += 3) for (let b = j * 9; b < j * 9 + 9; b += 3) { const x = F[a] - F[b], z = F[a + 1] - F[b + 1], r = F[a + 2] + F[b + 2], q = x * x + z * z; if (q < r * r) { const d = Math.sqrt(q) || 1e-3, k = (r - d) / d * 0.3; D[i * 2] += x * k; D[i * 2 + 1] += z * k; D[j * 2] -= x * k; D[j * 2 + 1] -= z * k; } }
    L.forEach((a, i) => { const pull = n < 150 ? 0.004 : 0; a.x += D[i * 2] - a.x * pull; a.z += D[i * 2 + 1] - a.z * pull; const r = Math.hypot(a.x, a.z); if (r < RING) { a.x *= RING / r; a.z *= RING / r; } face(a); });
  }
  return seats = L;
}
export const reach = () => Math.max(...meadow().map(a => Math.hypot(a.x, a.z))) + 1.8;
// 視点。q は近さ（0: 編み目が見える → 1: 256 匹が画面に収まる）、near は 1 匹がちょうど収まる近さ
export const FOV = 34, WIDE = 46, DMIN = 3.6;
const far = {}, step = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
// 群れの全員が、題とボタンを避けて画面に収まる距離と上下のずらし。傾き el ごとに求める
function fit(asp, el) {
  const lo = asp < 1 ? -0.52 : -0.64, hi = asp < 1 ? 0.78 : 0.76, R = reach(); let a = 20, b = 500, off = 0;
  for (let i = 0; i < 22; i++) { const dist = (a + b) / 2, w = view({ eye: eyeOf({ at: [0, 0.6, 0], el, dist }), at: [0, 0.6, 0], fov: WIDE, aspect: asp }); let x = 0, y0 = 9, y1 = -9; for (let k = 0; k < 36; k++) for (const h of [0, 2.4]) { const t = k / 36 * 2 * Math.PI, p = w.see([R * Math.cos(t), h, R * Math.sin(t)]); if (p[2] < 1) x = 9; x = Math.max(x, Math.abs(p[0])); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } off = (lo + hi - y0 - y1) / 2; x > 0.97 || y1 - y0 > hi - lo ? a = dist : b = dist; }
  return [b, off];
}
export function lens(asp) {
  const key = asp.toFixed(3); if (far[key]) return far[key]; const el = 34 + 28 * step((1.5 - asp) / 1.0), T = Array.from({ length: 19 }, (_, i) => fit(asp, Math.min(88, Math.max(3, i * 5)))), one = Math.max(8.9, 7.4 / asp);
  const all = e => { const k = Math.min(17.999, Math.max(0, e / 5)), i = Math.floor(k); return T[i].map((v, c) => v + (T[i + 1][c] - v) * (k - i)); }, dist = all(el)[0]; return far[key] = { el, all, dist, one, near: Math.log(one / DMIN) / Math.log(dist / DMIN) };
}
// 見る向き az・傾き tilt・近さ q・見ている地面の点 x, z から、カメラを決める
export function pose({ x = 0, z = 0, az = 0, tilt = 0, q }, asp) {
  const f = lens(asp), k = step((q - f.near) / (1 - f.near)), el = Math.min(88, Math.max(3, 14 + (f.el - 14) * k + tilt)), [d, off] = f.all(el), dist = DMIN * (f.dist / DMIN) ** q * (1 + (d / f.dist - 1) * k), hide = dist - 4.4 + (4.6 - dist + 4.4) * step((q - f.near) * 2.6);
  return { at: [x, 1.18 - 0.58 * k, z], az, el, dist, fov: FOV + (WIDE - FOV) * k, off: 0.05 + (off - 0.05) * k, k, hide };
}
// ---- 羊の跳躍。しゃがんで進む先へ向き、群れを跳び越え、着地で少し沈む。すれ違う 2 匹がぶつからないよう、それぞれ右へふくらむ
const turnTo = (a, b, k) => a + (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * k, CROUCH = 0.17, LAND = 0.80;
export const leap = (from, to, t0) => { const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz); return { from, to, t0, d, dir: d > 0.1 ? Math.atan2(-dz, dx) : to.yaw, span: 1250 + 26 * d, top: Math.min(6, 1.4 + 0.6 * Math.max(0, d - 6.5)) }; };
export function along({ from, to, t0, d, dir, span, top }, t) {
  const k = Math.min(1, Math.max(0, (t - t0) / span)), y0 = from.fly?.[0] ?? 0, at = (x, z, yaw, scale, y, nose, puff) => ({ x, z, yaw, scale, fly: [y, nose, puff], done: k >= 1 });
  if (k < CROUCH) { const c = k / CROUCH; return at(from.x, from.z, turnTo(from.yaw, dir, step(c)), from.scale, y0 * (1 - step(c)), 0, -0.2 * Math.sin(Math.PI * c)); }
  if (k < LAND) { const u = (k - CROUCH) / (LAND - CROUCH), w = Math.sin(Math.PI * u) * Math.min(1.3, d * 0.16), n = d || 1; return at(from.x + (to.x - from.x) * u - (to.z - from.z) / n * w, from.z + (to.z - from.z) * u + (to.x - from.x) / n * w, turnTo(dir, to.yaw, step((u - 0.45) / 0.55)), from.scale + (to.scale - from.scale) * u, 4 * top * u * (1 - u), 0.5 * Math.cos(Math.PI * u) * step(u * 8) * step((1 - u) * 8), 0.10 * Math.sin(Math.PI * u)); }
  const c = (k - LAND) / (1 - LAND); return at(to.x, to.z, turnTo(to.yaw, to.yaw, 1), to.scale, 0, 0, -0.26 * Math.sin(3 * Math.PI * c) * (1 - c) ** 2);
}
