// 編み方の決まり。次の段の 1 目は、下の段の「左・真上・右」の 3 目だけを見て決まる。見え方は 8 通り、決まりは 2^8 = 256 通り
export const N = 96, M = 88;                                           // 1 段の目の数、段の数
export const one = (n = N) => { const a = new Uint8Array(n); a[n >> 1] = 1; return a; };     // 1 段目: 背中のまん中の 1 目だけ色を変える
export function knit(rule, first = one(), m = M) {
  const n = first.length, g = new Uint8Array(n * m); g.set(first);
  for (let j = 1; j < m; j++) for (let i = 0, q = (j - 1) * n; i < n; i++) g[j * n + i] = rule >> (g[q + (i + n - 1) % n] << 2 | g[q + i] << 1 | g[q + (i + 1) % n]) & 1;
  return g;
}
// 鏡に映した決まり、2 色を入れ替えた決まり
export const mirror = r => { let o = 0; for (let k = 0; k < 8; k++) if (r >> k & 1) o |= 1 << ((k & 1) << 2 | k & 2 | k >> 2); return o; };
export const swap = r => { let o = 0; for (let k = 0; k < 8; k++) if (!(r >> k & 1)) o |= 1 << (7 - k); return o; };
export const family = r => Math.min(r, mirror(r), swap(r), mirror(swap(r)));                 // 同じ家族（88 組）は同じ番号
// 数を 2 進数にして、1 段目の背中のまん中に編み込む。2027 は 11111101011 で、3 目の並び 8 通りがすべて入っているので、256 匹がすべて違う模様になる
export const year = (y, n = N) => { const b = (y >>> 0).toString(2).slice(-n), a = new Uint8Array(n), o = (n - b.length) >> 1; for (let k = 0; k < b.length; k++) a[o + k] = +b[k]; return a; };
// 1 段ぶん進める
export const step = (rule, a) => a.map((v, i) => rule >> (a[(i + a.length - 1) % a.length] << 2 | v << 1 | a[(i + 1) % a.length]) & 1);
// それぞれの目が、8 つの決まりのどれ（前の段の 3 目の並び 0〜7）で編まれたか。1 段目は、どれでもない（255）
export const uses = g => g.map((_, o) => { if (o < N) return 255; const j = Math.floor(o / N) - 1, i = o % N; return g[j * N + (i + N - 1) % N] << 2 | g[j * N + i] << 1 | g[j * N + (i + 1) % N]; });
