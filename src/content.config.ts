import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const items = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/items' }),
  schema: z.object({
    kind: z.enum(['work', 'demo', 'slide']),
    title: z.string(),
    date: z.coerce.date(),
    url: z.string().optional(), // ないものは、まだ開けないので載せない
    speakerdeck: z.object({ id: z.string(), width: z.number(), height: z.number() }).optional(), // あれば埋め込む
    image: z.string().optional(), // public/media/ のファイル名
    video: z.string().optional(), // 動くものだけ。image はその最初のコマ
    draft: z.boolean().default(false), // 手元の確認画面にだけ出す
  }).refine((i) => i.speakerdeck || i.image, 'speakerdeck か image が要ります'),
});

export const collections = { items };
