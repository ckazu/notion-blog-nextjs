// パソコン向けの図。上に 256 匹の模様の一覧、下に、選んだ決まりで段が移り変わるようす
import { knit, step, N, M } from './rule.js';
const $ = i => document.getElementById(i), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), CREAM = rgb('#f4ead5'), GOLD = rgb('#ffb52e'), THIN = 128, FULL = 242;      // 生成りの目は後ろの羊が透けるように、色糸の目は濃く描く
export const WIDE = matchMedia('(min-width:1100px) and (min-height:700px)');
export class Chart {
  // first: 1 段目、dye: 番号 → 糸の色、pick: 一覧で選んだとき
  constructor({ first, dye, pick }) {
    Object.assign(this, { first, dye, pick, rule: 0, aim: -1, rows: [], n: 0, run: true, k: -1, on: 0, span: 6, k0: 0 }); const all = $('all'), at = e => { const r = all.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 16), y = Math.floor((e.clientY - r.top) / r.height * 16); return x < 0 || y < 0 || x > 15 || y > 15 ? -1 : y * 16 + x; };
    all.addEventListener('pointermove', e => this.point(at(e))); all.addEventListener('pointerleave', () => this.point(-1)); all.addEventListener('blur', () => this.point(-1)); all.addEventListener('click', e => { const r = at(e); if (r >= 0) pick(r); });
    all.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key], a = this.aim < 0 ? this.rule : this.aim; if (d) { e.preventDefault(); this.point((a + d + 256) % 256); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(a); } });
    $('run').addEventListener('click', () => this.go(!this.run));
  }
  go(run) { this.run = run; $('run').textContent = run ? '止める' : '動かす'; }
  get shown() { return WIDE.matches; }
  // 画面の点にぴったり合う大きさで描く。入りきらない列は左右を、段は古いほうを省く
  fit() {
    if (!this.shown) return; const d = Math.min(3, devicePixelRatio || 1), w = Math.floor($('chart').clientWidth - 36), c = this.c = Math.max(2, Math.round(w * d / N)), set = (e, x, y) => { e.width = x; e.height = y; e.style.width = x / d + 'px'; e.style.height = y / d + 'px'; };
    this.C = Math.min(N, Math.floor(w * d / c)); this.R = Math.min(M, Math.floor(w * 0.917 * d / c)); set($('flow'), this.C * c, this.R * c); this.T = Math.floor(w * d / 16); set($('all'), this.T * 16, this.T * 16); this.d = d; for (const i of ['ring', 'aim']) $(i).style.width = $(i).style.height = this.T / d + 'px'; this.list(); this.mark(); this.draw();
  }
  // 一覧。1 匹ぶんは、模様の始まり（背中のまん中の、首に近い所）を切り出す。点の粗い画面では 2×2 目を 1 点にまとめる
  list() {
    if (!this.shown || !this.T) return; this.all ??= [...Array(256).keys()].map(r => knit(r, this.first)); const T = this.T, g = Math.max(1, Math.round(this.d)), s = T - g, f = this.d < 1.5 ? 2 : 1, i0 = Math.floor((N - s * f) / 2), im = new ImageData(T * 16, T * 16), o = im.data;
    this.all.forEach((q, r) => { const dye = rgb(this.dye(r)), X = (r & 15) * T, Y = (r >> 4) * T; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let v = 0; for (let b = 0; b < f; b++) for (let a = 0; a < f; a++) v += q[(y * f + b) * N + i0 + x * f + a]; v /= f * f; const p = ((Y + y) * T * 16 + X + x) * 4; for (let c = 0; c < 3; c++) o[p + c] = CREAM[c] + (dye[c] - CREAM[c]) * v; o[p + 3] = THIN + (FULL - THIN) * v; } }); $('all').getContext('2d').putImageData(im, 0, 0);
  }
  point(r) { if (r === this.aim) return; this.aim = r; this.mark(); }
  mark() { const go = (e, r) => e.style.transform = `translate(${(r & 15) * this.T / this.d}px,${(r >> 4) * this.T / this.d}px)`; if (!this.T) return; go($('ring'), this.rule); $('aim').style.opacity = this.aim < 0 ? 0 : 1; if (this.aim >= 0) go($('aim'), this.aim); this.peek(); $('allno').textContent = this.aim < 0 ? `いまは ${this.rule} 番` : `${this.aim} 番`; }
  // 指した模様を、一覧の左に大きく見せる
  peek() {
    const e = $('peek'), r = this.aim; e.style.opacity = r < 0 ? 0 : 1; if (r < 0) return; const g = $('big'), n = 48, im = new ImageData(n, n), dye = rgb(this.dye(r)), q = this.all[r], i0 = (N - n) / 2; if (g.width !== n) g.width = g.height = n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) im.data.set([...(q[y * N + i0 + x] ? dye : CREAM), 255], (y * n + x) * 4); g.getContext('2d').putImageData(im, 0, 0); $('bigno').textContent = `${r} 番`; e.style.transform = `translateY(${Math.max(0, Math.min(16 * this.T / this.d - 176, ((r >> 4) + 0.5) * this.T / this.d - 88))}px)`;
  }
  // 決まりを替えて、1 段目からやり直す。span: 羊の体ぶん（88 段）にかける秒数
  start(rule, span) { this.rule = rule; this.span = span; this.k0 = 0; this.rows = [this.first]; this.n = 1; if (!this.run) { this.part = 1; this.k0 = span; while (this.n < (this.R ?? M)) { this.rows.push(step(rule, this.rows.at(-1))); this.n++; } }      // 止めているときは、体ぶんを一度に見せる
    $('flowno').textContent = rule; this.list(); this.mark(); this.draw(); }
  light(k, on) { this.k = k; this.on = on; }
  tick(dt) {
    if (!this.shown || !this.n) return; if (!this.run) { if (this.on !== this.was) this.draw(); return; }
    this.k0 += dt; const k = this.k0 / this.span, to = k < 1 ? Math.max(1, -3 + (M + 12) * (0.35 * k + 0.65 * k * k)) : M + 9 + (this.k0 - this.span) * 12; while (this.n < Math.floor(to)) { this.rows.push(step(this.rule, this.rows.at(-1))); this.n++; if (this.rows.length > this.R + 2) this.rows.shift(); } this.part = to - Math.floor(to); this.draw();
  }
  draw() {
    if (!this.shown || !this.c || !this.n) return; const { C, R, c, rows } = this, i0 = Math.floor((N - C) / 2), dye = rgb(this.dye(this.rule)), full = this.n > R, show = full ? rows.slice(-R - 1) : rows, H = R + 1, im = new ImageData(C, H), o = im.data; this.was = this.on;
    show.forEach((q, y) => { const b = show[y - 1]; for (let x = 0; x < C; x++) { const i = x + i0, p = (y * C + x) * 4, h = b && this.on && (b[(i + N - 1) % N] << 2 | b[i] << 1 | b[(i + 1) % N]) === this.k ? this.on : 0, v = q[i] ? dye : CREAM; for (let a = 0; a < 3; a++) o[p + a] = v[a] + (GOLD[a] - v[a]) * h * 0.9; o[p + 3] = Math.max(q[i] ? FULL : THIN, h * FULL); } });
    const t = this.tmp ??= document.createElement('canvas'); if (t.width !== C || t.height !== H) { t.width = C; t.height = H; } t.getContext('2d').putImageData(im, 0, 0); const g = $('flow').getContext('2d'), off = full ? Math.round(Math.min(1, this.part ?? 1) * c) : 0; g.imageSmoothingEnabled = false; g.clearRect(0, 0, C * c, R * c); g.drawImage(t, 0, -off, C * c, H * c);
    const top = full ? this.n - R - 1 : 0, y = (M - top) * c - off, e = $('end'); e.style.display = this.n > M && y > 0 ? '' : 'none'; e.style.transform = `translateY(${y / this.d}px)`; $('neck').style.transform = `translateY(${-(top * c + off) / this.d}px)`; $('rowno').textContent = `${this.n.toLocaleString()} 段目`;
  }
}
