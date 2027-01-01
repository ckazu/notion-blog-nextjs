// 編みぐるみの羊の形。どの部分も「中心線に沿って並ぶ輪」で表す。x が前、y が上、z が羊の左右
import { N, M } from './rule.js';
const { PI, hypot, sin, cos, min, max, round } = Math, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), len = a => hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cat = (K, t) => { const n = K.length - 1, s = min(n - 1e-6, max(0, t * n)), i = Math.floor(s), f = s - i, g = k => K[min(n, max(0, k))]; return K[0].map((_, c) => { const a = g(i - 1)[c], b = g(i)[c], d = g(i + 1)[c], e = g(i + 2)[c]; return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); }); };
// K: 節 [x, y, z, 上下の半径, 左右の半径]。1 段の高さが目の幅に合うように輪を並べる
function tube(K, n, { m, up = [0, 1, 0], aspect = 0.8, low = 0.35 } = {}) {
  const S = 800, P = Array.from({ length: S + 1 }, (_, i) => cat(K, i / S)), big = max(...P.map(p => (p[3] + p[4]) / 2));
  const step = p => 2 * PI * max((p[3] + p[4]) / 2, big * low) / n * aspect, need = [0]; for (let i = 1; i <= S; i++) need.push(need[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2], (P[i][3] - P[i - 1][3] + P[i][4] - P[i - 1][4]) / 2) / step(P[i]));
  m ??= max(3, round(need[S])); const rows = []; let u = up;
  for (let j = 0, i = 0; j <= m; j++) { const w = need[S] * j / m; while (i < S - 1 && need[i + 1] < w) i++; const f = min(1, max(0, (w - need[i]) / (need[i + 1] - need[i] || 1))), p = P[i].map((v, c) => v + (P[i + 1][c] - v) * f), a = P[max(0, i - 6)], b = P[min(S, i + 7)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); u = unit(add(u, t, -dot(u, t))); const v = cross(t, u); rows.push({ c: p.slice(0, 3), u: u.map(q => q * p[3]), v: v.map(q => q * p[4]) }); }
  return { n, m, rows };
}
export const COLOR = { body: 0, plain: 1, horn: 2, hoof: 3, thread: 4 };
// 首から後ろへ turn（度）だけ顔を回す
const turned = (K, a, o = [0.95, 0, 0]) => K.map(([x, y, z, ...r]) => [o[0] + (x - o[0]) * cos(a) + z * sin(a), y, -(x - o[0]) * sin(a) + z * cos(a), ...r]);
export const TURN = 26 * PI / 180;
export function sheep() {
  const T = K => turned(K, -TURN), parts = [], put = (name, p, color, cord = 0) => parts.push({ name, ...p, color, cord });
  put('body', tube([[0.98, 1.72, 0, 0.36, 0.34], [0.86, 1.60, 0, 0.52, 0.48], [0.62, 1.40, 0, 0.72, 0.68], [0.24, 1.26, 0, 0.84, 0.84], [-0.24, 1.22, 0, 0.88, 0.92], [-0.72, 1.24, 0, 0.84, 0.90], [-1.14, 1.29, 0, 0.66, 0.70], [-1.38, 1.33, 0, 0.36, 0.38], [-1.45, 1.35, 0, 0.05, 0.05]], N, { m: M }), COLOR.body);
  put('neck', tube([[1.12, 1.92, 0, 0.27, 0.27], [0.98, 1.74, 0, 0.33, 0.31], [0.78, 1.52, 0, 0.40, 0.36], [0.66, 1.42, 0, 0.30, 0.30]], 34), COLOR.plain);
  const H = T([[0.732, 2.065, 0, 0.004, 0.004], [0.765, 2.06, 0, 0.15, 0.15], [0.835, 2.045, 0, 0.26, 0.26], [0.955, 2.02, 0, 0.352, 0.35], [1.16, 1.95, 0, 0.40, 0.39], [1.40, 1.82, 0, 0.34, 0.33], [1.62, 1.68, 0, 0.27, 0.26], [1.76, 1.595, 0, 0.205, 0.20], [1.83, 1.55, 0, 0.10, 0.10], [1.845, 1.54, 0, 0.004, 0.004]]), head = tube(H, 42); put('head', head, COLOR.plain);
  for (const s of [1, -1]) {
    put('ear', tube(T([[1.02, 2.10, 0.28 * s, 0.05, 0.05], [1.00, 2.10, 0.40 * s, 0.055, 0.12], [0.98, 2.06, 0.58 * s, 0.05, 0.16], [0.97, 1.99, 0.76 * s, 0.045, 0.12], [0.97, 1.95, 0.86 * s, 0.02, 0.02]]), 16), COLOR.plain);
    put('horn', tube(T(Array.from({ length: 16 }, (_, n) => { const i = n - 1, t = n ? i / 14 : -0.05, a = 1.25 - t * 7.4, r = 0.27 * (1 - 0.50 * t), w = i === 14 ? 0.012 : n === 0 ? 0.006 : 0.115 * (1 - 0.72 * t); return [0.90 + cos(a) * r, 2.13 + sin(a) * r, (0.24 + 0.30 * Math.pow(max(0, t), 0.8)) * s, w, w]; })), 12, { low: 0.6 }), COLOR.horn);
  }
  for (const [x, z] of [[0.56, 0.36], [0.56, -0.36], [-0.80, 0.38], [-0.80, -0.38]]) put('leg', tube([[x, 0.86, z, 0.23, 0.23], [x, 0.60, z, 0.20, 0.20], [x, 0.30, z, 0.165, 0.165], [x, 0.10, z, 0.175, 0.175], [x, 0.02, z, 0.15, 0.15], [x, 0.0, z, 0.03, 0.03]], 22, { up: [1, 0, 0] }), COLOR.hoof);
  put('tail', tube([[-1.36, 1.50, 0, 0.10, 0.10], [-1.50, 1.46, 0, 0.13, 0.13], [-1.62, 1.32, 0, 0.13, 0.13], [-1.66, 1.17, 0, 0.09, 0.09], [-1.66, 1.10, 0, 0.02, 0.02]], 15), COLOR.plain);
  // 刺しゅうの目と鼻。頭の面の上に糸を置く
  const at = (a, t) => { const f = max(0, min(1, t)) * head.m, j = min(head.m - 1, Math.floor(f)), k = f - j, A = head.rows[j], B = head.rows[j + 1], mix = q => A[q].map((v, i) => v + (B[q][i] - v) * k), c = mix('c'); return { c, p: add(add(c, mix('u'), cos(a)), mix('v'), sin(a)) }; };
  // 面の上の点 (a0, t0) から、顔の横へ dx・下へ dy だけ離れた所を、面に沿って探す
  const cord = (a0, t0, L, r) => {
    const o = at(a0, t0).p, ea = add(at(a0 + 0.02, t0).p, at(a0 - 0.02, t0).p, -1), et = add(at(a0, t0 + 0.01).p, at(a0, t0 - 0.01).p, -1), n0 = unit(cross(ea, et)), n = dot(n0, add(o, at(a0, t0).c, -1)) < 0 ? n0.map(v => -v) : n0, H = unit(cross([0, 1, 0], n)), V = unit(cross(H, n)).map(v => v), D = V[1] > 0 ? V.map(v => -v) : V;
    const K = L.map(([dx, dy], i) => { let a = a0, t = t0; for (let k = 0; k < 14; k++) { const p = add(at(a, t).p, o, -1), ex = dx - dot(p, H), ey = dy - dot(p, D), A = add(at(a + 0.01, t).p, at(a - 0.01, t).p, -1).map(v => v / 0.02), T = add(at(a, t + 0.005).p, at(a, t - 0.005).p, -1).map(v => v / 0.01), m = [dot(A, H), dot(T, H), dot(A, D), dot(T, D)], d = m[0] * m[3] - m[1] * m[2]; a += (ex * m[3] - ey * m[1]) / d * 0.8; t += (ey * m[0] - ex * m[2]) / d * 0.8; } const q = at(a, t), w = i === 0 || i === L.length - 1 ? r * 0.55 : r; return [...add(q.p, unit(add(q.p, q.c, -1)), 0.030), w, w]; });
    return tube(K, 6, { m: 16, up: [0.6, 0.8, 0.1] });
  };
  const arc = (w, h, n = 9) => Array.from({ length: n }, (_, i) => { const x = i / (n - 1) * 2 - 1; return [w * x, h * (1 - x * x)]; });
  for (const s of [1, -1]) put('eye', cord(0.86 * s, 0.574, arc(0.082, 0.046), 0.018), COLOR.thread, 1);
  for (const s of [1, -1]) put('nose', cord(0, 0.845, [0, 0.33, 0.66, 1].map(t => [s * 0.085 * t, 0.035 - 0.045 * t]), 0.015), COLOR.thread, 1);
  return parts;
}
// 部分の輪を 1 枚の表にする（1 部分 = 3 行: 中心、上向きの半径、横向きの半径）
export function table(parts) { const w = max(...parts.map(p => p.m)) + 1, d = new Float32Array(w * parts.length * 3 * 4); parts.forEach((p, k) => { for (let j = 0; j < w; j++) { const r = p.rows[min(j, p.m)]; [r.c, r.u, r.v].forEach((v, q) => d.set([...v, 0], ((k * 3 + q) * w + j) * 4)); } }); return { d, w, h: parts.length * 3 }; }
