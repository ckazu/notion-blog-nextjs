import { defineConfig } from 'astro/config';
import { existsSync } from 'node:fs';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { gtmBody, gtmHead } from './src/gtm.js';

const site = 'https://www.ckazu.dev';

// 置いた資料とデモは自前の HTML なので、書き出すときに解析と、共有したときに出る題と画像（public/ogp/<名前>.jpg）を足す
const finishPage = async (dir, folder, name) => {
  const file = new URL(`${folder}/${name}/index.html`, dir);
  const html = await readFile(file, 'utf8');
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  const share = existsSync(new URL(`ogp/${name}.jpg`, dir)) ? [
    ...(title && !html.includes('property="og:title"') ? [`<meta property="og:title" content="${title.replaceAll('"', '&quot;')}">`] : []),
    '<meta property="og:type" content="article">',
    `<meta property="og:url" content="${site}/${folder}/${name}/">`,
    `<meta property="og:image" content="${site}/ogp/${name}.jpg">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
  ] : [];
  await writeFile(file, html.replace('</head>', () => `${[...share, gtmHead].join('\n')}\n</head>`).replace(/<body[^>]*>/, (tag) => `${tag}\n${gtmBody}`));
};

const publicFiles = {
  name: 'public-files',
  hooks: {
    // public/slides/ の資料と public/demos/ のデモを、公開したときと同じ URL で手元でも開けるようにする
    'astro:server:setup': ({ server }) => {
      server.middlewares.use((req, res, next) => {
        const [path, query] = req.url.split('?');
        const page = path.match(/^\/(?:slides|demos)\/[\w-]+(\/?)$/);
        if (!page || !existsSync(new URL(`./public${path.replace(/\/$/, '')}/index.html`, import.meta.url))) return next();
        if (!page[1]) return res.writeHead(307, { location: `${path}/` }).end();
        req.url = `${path}index.html${query ? `?${query}` : ''}`;
        next();
      });
    },
    // 書き出したページからリンクしていない資料、デモ、絵、動画を外す。draft のものが公開されないようにする
    'astro:build:done': async ({ dir, logger }) => {
      const pages = ['index.html', 'slides/index.html', 'demos/index.html', 'works/index.html'].map((f) => new URL(f, dir)).filter((f) => existsSync(f));
      const html = (await Promise.all(pages.map((f) => readFile(f, 'utf8')))).join('');
      for (const [folder, end] of [['media', ''], ['slides', '/'], ['demos', '/']]) {
        if (!existsSync(new URL(`${folder}/`, dir))) continue;
        for (const f of await readdir(new URL(`${folder}/`, dir), { withFileTypes: true })) {
          if (end && !f.isDirectory()) continue;
          if (html.includes(`"/${folder}/${f.name}${end}"`)) {
            if (end) await finishPage(dir, folder, f.name);
            continue;
          }
          await rm(new URL(`${folder}/${f.name}`, dir), { recursive: true });
          if (end) await rm(new URL(`ogp/${f.name}.jpg`, dir), { force: true });
          logger.info(`公開しないため外した: ${folder}/${f.name}`);
        }
      }
    },
  },
};

export default defineConfig({ site, devToolbar: { enabled: false }, integrations: [publicFiles] });
