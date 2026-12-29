import { getCollection } from 'astro:content';

// 触れるものを先に、読むものをあとに置く
const all = [
  { kind: 'work', path: '/works/', label: 'ゲーム・アプリ' },
  { kind: 'demo', path: '/demos/', label: 'デモ' },
  { kind: 'slide', path: '/slides/', label: 'スライド' },
] as const;

export const items = (await getCollection('items', (i) => i.data.url && (import.meta.env.DEV || !i.data.draft))).map((i) => i.data)
  .sort((a, b) => b.date.getTime() - a.date.getTime());
export type Item = (typeof items)[number];

// 開けるものがある種類だけ、ページを作る
export const kinds = all.filter((k) => items.some((i) => i.kind === k.kind));
