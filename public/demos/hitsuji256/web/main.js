import { Scene, SETTLE } from './scene.js';
import { knit, year, uses, N, M } from './rule.js';
import { yarns, view, eyeOf, DYES, FLAT, DMIN, meadow, reach, lens, pose, leap, along } from './herd.js';
import { Chart, WIDE } from './chart.js';
const $ = i => document.getElementById(i), q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches && !q.has('move'), box = $('stage'), small = Math.min(innerWidth, innerHeight) < 600;
const v = { rule: 126, first: year(2027), yaw: 1.0, stand: { x: 0, z: 0, yaw: 1.0, scale: 1 }, air: [], wave: M + 9, knitT: null, spread: -9, scale: 1, live: true, busy: 0, old: null, tour: [], timer: 0, cue: null, keep: false, idle: !q.has('still'), clock: 0, beat: 0, last: 0, rest: 0, slow: 0, see: new Float32Array(256).fill(1), lit: { k: 0, on: 0, hover: false, until: 0 }, auto: { on: false, t: 0 }, drag: false };
// 視点。x・z: 見ている地面の点、az: 向き、tilt: 傾き、q: 近さ（herd.js の pose）。cam が goal を追いかける
const cam = { x: 0, z: 0, az: 0, tilt: 0, q: 0 }, goal = { ...cam }, vel = { x: 0, z: 0, az: 0, tilt: 0, q: 0 }, KEYS = Object.keys(cam);
let s, list = [], P; const yarn = yarns(v.first), chart = new Chart({ first: v.first, dye: r => DYES[yarn.of(r)], pick: r => { halt(); auto(false); $('hint').classList.add('off'); const a = list.find(a => a.rule === r); if (r !== v.rule && a) call(a); else move({ x: 0, z: 0, q: near(), tilt: 0 }); } });

// 8 つで 1 組の決まり。上に前の段の 3 目、下に次の目。押すと、下の目が石のように裏返る
const V = (x, y, c) => `<path d="M${x} ${y}l5 9 5-9" fill="none" stroke="#1d2a3a" stroke-opacity=".32" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x} ${y}l5 9 5-9" fill="none" stroke="${c}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const CREAM = '#f4ead5', NAME = b => b ? '色糸' : '生成り';
const keys = [7, 6, 5, 4, 3, 2, 1, 0].map(k => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span class="up"><svg viewBox="0 0 52 25" aria-hidden="true">${[4, 2, 1].map((m, i) => V(6 + 15 * i, 8, k & m ? 'var(--yarn)' : CREAM)).join('')}</svg></span><span class="coin"><span>${['var(--yarn)', CREAM].map(c => `<i><svg viewBox="0 0 28 28" aria-hidden="true"><g transform="translate(14 14.5) scale(1.3)">${V(-5, -4.5, c)}</g></svg></i>`).join('')}</span></span>`;
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') point(k); }); b.addEventListener('pointerleave', () => point(-1)); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) point(k); }); b.addEventListener('blur', () => point(-1)); b.addEventListener('click', () => { halt(); auto(false); flip(k); const p = pose(goal, asp()), [x, y, z] = eye(p).see([0, 1.2, 0]); if (z < 0 || Math.abs(x) > 0.8 || Math.abs(y + p.off) > 0.65) move({ x: 0, z: 0 }); }); $('rules').append(b); return { k, b }; });
function panel() {
  const dye = DYES[yarn.of(v.rule)]; box.style.setProperty('--yarn', dye); for (const { k, b } of keys) { const on = v.rule >> k & 1; b.setAttribute('aria-pressed', !!on); b.setAttribute('aria-label', `前の段が ${[4, 2, 1].map(m => NAME(k & m)).join('・')} なら、次は${NAME(on)}`); }
  $('no').textContent = `${v.rule} 番の羊`;
}
const flip = k => { choose(v.rule ^ 1 << k); shine(k); };
// 決まり k で編んだ目を、羊の上で光らせる。指している間（hover）と、押してから編み上がるまで（until）
let aim = 0; const point = k => { clearTimeout(aim); if (k < 0) { v.lit.hover = false; return; } if (v.idle) aim = setTimeout(() => { if (performance.now() > v.lit.until) { Object.assign(v.lit, { k, hover: true }); tip(); } }, 140); };
const shine = k => { clearTimeout(aim); Object.assign(v.lit, { k, shown: -1, hover: false, until: performance.now() + 4600 }); tip('裏返したのは 1 つ。残りの 7 つはそのままです'); };
function tip(text = `光っている ${uses(v.g).reduce((a, u) => a + (u === v.lit.k), 0).toLocaleString()} 目を、この決まりで編んでいます`) { v.lit.told = true; $('tip').textContent = text; for (const { k, b } of keys) b.classList.toggle('lit', k === v.lit.k); }
function glow(t, dt) {
  const l = v.lit, to = l.hover || t < l.until ? 1 : 0, was = l.on; l.on = Math.min(1, Math.max(0, was + Math.sign(to - was) * dt / 0.35)); if (l.k !== l.shown) { l.shown = l.k; l.calm = t + 400; } const rate = l.on !== was || t < l.calm ? 1 : 0;
  if (rate || l.rate) { const e = l.on * l.on * (3 - 2 * l.on); s.glow(l.k, e, rate); chart.light(l.k, e); if (!v.idle) { s.dirty(); wake(); } } l.rate = rate; if (!to && l.told) { l.told = false; $('tip').textContent = TIP; for (const { b } of keys) b.classList.remove('lit'); }
}
const TIP = $('tip').textContent;
// 羊も視点も止まっていて、しぐさだけを描いているか。このときカードを押したら、描き方を粗くせず、重ねた絵の上で編み替わる所だけを描き直す（粗くすると、押した瞬間に全体の明るさと影が変わって見える）
const calm = t => v.begun && v.idle && t >= v.busy && !v.go && !v.cue && !v.air.length && v.now === 1 && v.spread >= reach() + 10;
// 中央の羊を決める。カードを押したときは、今の模様を、同じ色の糸で首から順に編み直す。群れから来た羊（come）は、自分の模様のまま立つ。まだ編み上がっていない羊なら、生成りから編む
function choose(rule, come) {
  const soft = !come && calm(performance.now()), n = s.n, now = v.g && v.wave < M ? v.g.map((c, i) => Math.floor(i / N) < v.wave ? c : v.old?.[i] ?? 0) : v.g; if (!come && v.begun) { if (!soft) v.see[v.rule] = 0; yarn.carry(v.rule, rule); } v.air = v.air.filter(f => f.who !== rule); v.rule = rule; v.old = come ? null : now ?? null; v.g = knit(rule, v.first); s.front(v.g, v.old, yarn.of(rule), { ...v.stand, who: yarn.who(rule) }); const done = still && !v.begun || come?.wave > M; v.wave = done ? M + 9 : -3; v.knitT = done ? null : performance.now();   // 視差効果を減らす設定でも、押したときの色の変化は見せる（自動の動きと、ひとりでに動く視点は止める）
  s.wave(v.wave); lay(); panel(); chart.start(rule, v.knitT === null ? 6 : 3); if (soft) s.n = n; else wake();
}
// 群れを並べる。中央に出ている羊の席は空けておく。模様は、中央から外へ順に編み上がる
const rows = a => -3 + (M + 12) * Math.min(1, Math.max(0, (v.spread - a.r) / 9));
function lay() { list = meadow().map(a => ({ ...a, r: Math.hypot(a.x, a.z), scale: a.rule === v.rule ? 0 : a.scale, see: v.see[a.rule], dye: yarn.of(a.rule), who: yarn.who(a.rule) })); for (const a of list) a.wave = rows(a); s.recast = 0; s.place(list); }

// 羊を呼ぶ: 選んだ羊が群れを跳び越えて中央に降り、前の羊は自分の席へ跳んで帰る。stay: 降りたあと、いまの視点に戻す（自動で見るとき）。そうでなければ、そばへ寄る
function call(a, stay) {
  const now = performance.now(), from = { x: a.x, z: a.z, yaw: a.yaw, scale: a.scale, fly: a.fly }, old = v.rule, was = v.stand, seat = meadow().find(q => q.rule === old); v.yaw = 1.0 - goal.az * Math.PI / 180; v.stand = from; choose(a.rule, a);
  v.air = v.air.filter(f => f.who !== 'front'); const f = leap(from, { x: 0, z: 0, yaw: v.yaw, scale: 1 }, now + 160); v.air.push({ who: old, ...leap(was, seat, now) }, { who: 'front', ...f }); fly(now);
  // 少し引いて跳ぶ所を見せ、降りてくるのに合わせて寄る
  const wide = near() + 0.17, close = goal.q < wide, back = stay ? { x: goal.x, z: goal.z, q: goal.q, tilt: goal.tilt } : { x: 0, z: 0, q: near(), tilt: 0 }; v.keep = close; if (close) move({ x: 0, z: 0, q: wide, tilt: 0 }, false, 5.5); v.cue = stay && !close ? null : [f.t0 + f.span * (close ? 0.66 : 0.42), back];
}
function fly(t) { for (const f of v.air) { const p = along(f, t); f.done = p.done; if (f.who === 'front') { v.stand = p; s.stand({ ...p, who: yarn.who(v.rule) }); } else { const a = list.find(a => a.rule === f.who); if (a) Object.assign(a, { x: p.x, z: p.z, yaw: p.yaw, scale: p.scale, fly: p.fly }); } } v.air = v.air.filter(f => !f.done); s.recast = 0; s.place(list); }
const asp = () => s.w / s.h, tie = (o, r) => { const d = Math.hypot(o.x, o.z); if (d > r) { o.x *= r / d; o.z *= r / d; } return o; }, home = o => tie(o, reach() * Math.min(1, 1.6 * (1 - o.q)));   // home: 離れるほど、群れの中央へ寄せる
const lim = o => { o.q = Math.min(1, Math.max(0, o.q)); tie(o, reach()); const base = pose({ ...o, tilt: 0 }, asp()).el; o.tilt = Math.min(88 - base, Math.max(3 - base, o.tilt)); };
function camera() { P = pose(cam, asp()); const far = P.dist, R = reach(); s.look({ ...P, mist: [far + 3.5 + 5 * P.k, far + 36 + 94 * P.k] }); s.box.r = Math.min(R + 2, 13 * 1.12 ** Math.ceil(Math.log(Math.max(1, (far * 1.15 + 4) / 13)) / Math.log(1.12))); const c = 1 - Math.min(1, s.box.r / (R + 2)) ** 3; s.box.c.set(cam.x * c, 0.8, cam.z * c); }
// カメラと見ている所のあいだに入った羊は、1 匹ごと消す。半分だけ見える羊を残さないよう、消えるのも現れるのも時間で変える。羊を呼ぶあいだ（keep）は、少し引いても、隠した羊を戻さない
function veil(dt) { const o = eyeOf(P), edge = v.keep ? P.dist - 4.4 : P.hide; let on = false; for (const a of list) { const to = Math.hypot(a.x - o[0], 1.2 - o[1], a.z - o[2]) > edge - 0.8 + (a.see > 0.5 ? -0.2 : 0.2) ? 1 : 0; if (a.see !== to) { a.see = v.see[a.rule] = Math.min(1, Math.max(0, a.see + Math.sign(to - a.see) * dt / 0.22)); on = true; } } if (on) { s.recast = 0; s.place(list); } return on; }
const wake = (ms = 500) => { v.busy = Math.max(v.busy, performance.now() + ms); };
// 視点を動かす。hand: 手で動かしたとき（すぐ付いてくる）。それ以外は、ゆっくり近づく。視差効果を減らす設定でも、羊を選んだときの動きは見せる（ひとりでに始まる動きだけを止める）
function move(to, hand, stiff = 3.6) { Object.assign(goal, to); lim(goal); v.stiff = hand ? 26 : stiff; if (still && hand && !v.go) { Object.assign(cam, goal); for (const k of KEYS) vel[k] = 0; camera(); } else v.go = true; $('zoom').value = Math.round(goal.q * 1000); wake(); }
const near = () => lens(asp()).near, glide = to => move(to);

// 自動の見せ方: 1 匹編む → 決まりを 1 つずつ変える → 離れて群れを見せる
function tour() { v.tour = [[5200, () => flip(2)], [4600, () => flip(6)], [4600, () => flip(5)], [4600, () => move({ x: 0, z: 0, q: asp() < 0.8 ? 0.86 : 1, az: 28, tilt: 0 })]]; next(); }
const next = () => { const t = v.tour.shift(); if (t) v.timer = setTimeout(() => { if (!v.live || document.hidden) { v.tour.unshift([1000, t[1]]); return next(); } t[1](); next(); }, t[0]); };
// 自動で見る: 羊が降りてから WAIT 秒待って、次の番号の羊を呼ぶ。視点を動かしても続き、羊や決まりを自分で選ぶと止まる
const WAIT = 5; function auto(on) { const a = v.auto; if (a.on === on) return; a.on = on; a.t = on ? WAIT - 0.7 : 0; $('auto').setAttribute('aria-pressed', on); $('auto').style.setProperty('--p', 0); if (on) { halt(); $('hint').classList.add('off'); chart.go(true); } }
function play(dt) { const a = v.auto; if (!a.on || v.air.length || v.drag) return; a.t += dt; $('auto').style.setProperty('--p', Math.min(1, a.t / WAIT).toFixed(3)); if (a.t < WAIT) return; a.t = 0; const r = (v.rule + 1) % 256; call(list.find(b => b.rule === r), true); }
const halt = () => { clearTimeout(v.timer); v.tour = []; v.cue = null; v.keep = false; };

const pace = { n: 0, sum: 0, last: 0 };
const size = q => { v.now = q; const r = box.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.6) * q; s.size(Math.max(2, Math.round(r.width * k)), Math.max(2, Math.round(r.height * k))); };
const fit = () => { size(v.scale); chart.fit(); if (list.length) { lim(goal); lim(cam); camera(); } wake(); };
function adapt(t) { const d = t - pace.last; pace.last = t; if (d > 250 || d <= 0) return; pace.sum += d; if (++pace.n < 24) return; const ms = pace.sum / pace.n; pace.n = pace.sum = 0; if (ms > 26 && v.scale > 0.5) { v.scale = Math.max(0.5, v.scale * (ms > 45 ? 0.66 : 0.82)); fit(); } }
const breathe = dt => { v.clock += dt; v.rest = Math.min(1, v.rest + dt / 1.5); s.idle(v.clock, dt, v.rest); };
let prev = 0;
function tick(t) {
  requestAnimationFrame(tick); const real = Math.min(0.5, (t - prev) / 1000), dt = Math.min(0.05, real); prev = t; v.live = scrollY < box.clientHeight; if (!v.live) return;      // 説明まで送って羊が見えないときは休む（見えているかの通知に頼ると、枠の中で開いたときに止まったままになることがある）
  let move = false;
  if (v.knitT !== null) { const k = (t - v.knitT) / 3000; v.wave = -3 + (M + 12) * (0.35 * k + 0.65 * k * k); if (k >= 1) { v.wave = M + 9; v.knitT = null; } const soft = calm(t), n = s.n; s.wave(v.wave); if (soft) s.n = n; else move = true; }
  if (v.spread < reach() + 10) { v.spread += dt * (cam.q > near() + 0.12 ? 13 : 2.4); for (const a of list) a.wave = rows(a); s.place(list); move = true; }
  if (v.go) { let far = 0; for (let n = 0; n < 4; n++) for (const k of KEYS) { vel[k] += (v.stiff ** 2 * (goal[k] - cam[k]) - 2 * v.stiff * vel[k]) * dt / 4; cam[k] += vel[k] * dt / 4; } for (const k of KEYS) far = Math.max(far, (Math.abs(goal[k] - cam[k]) + Math.abs(vel[k]) * 0.1) * (k === 'q' ? 60 : k === 'x' || k === 'z' ? 4 : 1)); if (far < 0.02) { Object.assign(cam, goal); for (const k of KEYS) vel[k] = 0; v.go = false; } camera(); move = true; }
  glow(t, dt); chart.tick(dt); play(real);
  if (v.cue && t > v.cue[0]) { const to = v.cue[1]; v.cue = null; glide(to); } if (v.keep && !v.go && !v.cue) v.keep = false;
  if (v.air.length) { fly(t); breathe(dt); move = true; } if (veil(dt)) move = true; if (move) wake(450);
  if (t < v.busy) { if (v.now !== v.scale) size(v.scale); s.n = Math.max(1, s.n); s.draw(move ? 0.72 : 0.35); s.held = 8; adapt(t); } else { if (v.now !== 1) { size(1); s.held = 0; }      // 止まったら、元の細かさで重ねる
    if (s.held) { s.n = s.held; s.held = 0; } pace.last = t;
    if (!v.idle) return void s.draw(); if (s.n > SETTLE && t < v.beat + 30) return; v.beat = Math.min(t, Math.max(v.beat + 1000 / 30, t - 1000 / 30)); const gap = t - v.last; v.last = t; breathe(Math.min(0.1, gap / 1000)); s.draw(0, true);      // 眠っているしぐさは毎秒 30 コマ
    if (gap < 400) v.slow += ((gap > 70 ? 1 : 0) - v.slow) * 0.03; if (v.slow > 0.6) { v.idle = false; s.dirty(); } }      // 描くのが間に合わない端末では、しぐさを止めて、きれいな静止画にする
}
// 画面の点（-1〜1）と、その先の地面（高さ 0.8）
const spot = e => { const r = $('c').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
const eye = p => view({ eye: eyeOf(p), at: p.at, fov: p.fov, aspect: asp() });
function ground([x, y], p) { const d = eye(p).ray(x, y - p.off), o = eyeOf(p); if (d[1] > -0.03) return null; const t = (0.8 - o[1]) / d[1]; return [o[0] + d[0] * t, o[2] + d[2] * t]; }
// 近づくときは指した所へ寄り、離れるときは群れの中央へ戻っていく
function zoom(dq, at) { const o = { ...goal }, a = at && ground(at, pose(o, asp())); o.q = Math.min(1, Math.max(0, o.q + dq)); if (a && dq < 0) { const b = ground(at, pose(o, asp())); if (b) { o.x += a[0] - b[0]; o.z += a[1] - b[1]; } } if (dq > 0) home(o); move({ q: o.q, x: o.x, z: o.z }, true); }
function turn(dx, dy) { move({ az: goal.az + dx * 0.32, tilt: goal.tilt + dy * 0.26 }, true); }
function slide(dx, dy) { const p = pose(goal, asp()), u = 2 * p.dist * Math.tan(p.fov * Math.PI / 360) / $('c').clientHeight, a = p.az * Math.PI / 180, fw = dy * u / Math.max(0.35, Math.sin(p.el * Math.PI / 180)), sd = dx * u; move({ x: goal.x - Math.cos(a) * fw - Math.sin(a) * sd, z: goal.z - Math.sin(a) * fw + Math.cos(a) * sd }, true); }
// 指した所にいる羊。いちばん手前のもの
function find(e) {
  const [x, y] = spot(e), w = eye(P); let best = null, z0 = 1e9; for (const a of [...list, { x: 0, z: 0, scale: 1, front: true }]) { if (!a.scale || a.see < 0.5) continue; const [px, py, z] = w.see([a.x, 1.25, a.z]), u = 1.2 / (z * Math.tan(P.fov * Math.PI / 360)); if (z > 0 && z < z0 && Math.hypot((px - x) * asp(), py + P.off - y) < u) { z0 = z; best = a; } } return best;
}
// 羊を押すと、目の前（中央の空き地）に来る。向きは、いま見ている側に合わせる
function pick(e) { const a = find(e); if (!a) return; halt(); if (!a.front) { auto(false); call(a); } else if (goal.q > near() + 0.02) move({ x: 0, z: 0, q: near(), tilt: 0 }); }
function hands() {
  const c = $('c'), on = new Map(); let far = 0, two = null, wheel = 0, mode = 'zoom'; const used = spin => { if (spin && v.auto.on && v.cue) delete v.cue[1].tilt; else halt(); $('hint').classList.add('off'); };      // 自動で見ている途中に回り込んでも、羊が降りたら元の近さへ戻る
  const pair = () => { const [a, b] = [...on.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  c.addEventListener('pointerdown', e => { on.set(e.pointerId, [e.clientX, e.clientY]); v.drag = true; c.setPointerCapture(e.pointerId); if (on.size === 1) far = 0; if (on.size === 2) { two = pair(); far = 99; } });
  c.addEventListener('pointermove', e => {
    const p = on.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') c.style.cursor = find(e) ? 'pointer' : ''; return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; on.set(e.pointerId, [e.clientX, e.clientY]);
    if (on.size === 2) { const n = pair(); if (two.d > 8 && n.d > 8) zoom(-Math.log(n.d / two.d) / Math.log(lens(asp()).dist / DMIN), spot({ clientX: n.x, clientY: n.y })); slide(n.x - two.x, n.y - two.y); two = n; used(); return; }
    if (on.size > 2) return; far += Math.abs(dx) + Math.abs(dy); if (far > 6) { c.style.cursor = 'grabbing'; e.buttons & 2 || e.shiftKey ? slide(dx, dy) : turn(dx, dy); used(!(e.buttons & 2 || e.shiftKey)); }
  });
  const up = e => { if (!on.delete(e.pointerId)) return; v.drag = on.size > 0; two = null; c.style.cursor = ''; if (e.type === 'pointerup' && far <= 6 && e.button === 0) { $('hint').classList.add('off'); pick(e); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
  // ホイール。説明を読んでいる途中（ページが下へ動いているとき）は、ふつうに送る
  c.addEventListener('wheel', e => { const t = performance.now(), dy = e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? 400 : 1); if (t - wheel > 220) mode = !e.ctrlKey && scrollY > 2 ? 'page' : 'zoom'; wheel = t; if (mode === 'page') return; e.preventDefault(); zoom(Math.max(-0.12, Math.min(0.12, dy * (e.ctrlKey ? 0.006 : 0.0011))), spot(e)); used(); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: () => turn(-36, 0), ArrowRight: () => turn(36, 0), ArrowUp: () => turn(0, 24), ArrowDown: () => turn(0, -24), '+': () => zoom(-0.06), ';': () => zoom(-0.06), '=': () => zoom(-0.06), '-': () => zoom(0.06) }[e.key]; if (k && !e.metaKey && !e.ctrlKey) { e.preventDefault(); k(); used(); } });
  $('zoom').addEventListener('input', () => { const q = $('zoom').value / 1000, o = { x: goal.x, z: goal.z, q }; move(q > goal.q ? home(o) : o, true); used(); });
  $('auto').addEventListener('click', () => auto(!v.auto.on));
}
try {
  s = new Scene($('c'), { fine: !small }); s.max = small ? 48 : 96; s.hill(FLAT); if (q.has('rule')) v.rule = +q.get('rule') & 255; if (still) v.spread = 99; fit(); s.flock(v.first, []); cam.q = goal.q = near(); choose(v.rule); $('zoom').value = goal.q * 1000; camera(); veil(9); hands(); new ResizeObserver(fit).observe(box); WIDE.addEventListener('change', () => chart.fit());
  s.draw(1); $('wait').style.opacity = 0; $('c').classList.add('on'); if (!still && !q.has('rule')) tour(); v.begun = true; if (q.has('auto')) auto(true); requestAnimationFrame(tick); window.__ready = { s, v, cam, goal, move, choose, near, list: () => list, pose: () => P };
} catch (e) { console.error(e); $('msg').textContent = 'この端末では羊を描けませんでした。下の絵をご覧ください。'; }
