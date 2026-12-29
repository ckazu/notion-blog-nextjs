import { defineConfig } from 'astro/config';
import { existsSync } from 'node:fs';
import { readdir, readFile, rm } from 'node:fs/promises';

const publicFiles = {
  name: 'public-files',
  hooks: {
    // public/slides/ の資料を、公開したときと同じ URL で手元でも開けるようにする
    'astro:server:setup': ({ server }) => {
      server.middlewares.use((req, res, next) => {
        const [path, query] = req.url.split('?');
        const deck = path.match(/^\/slides\/[\w-]+(\/?)$/);
        if (!deck || !existsSync(new URL(`./public${path.replace(/\/$/, '')}/index.html`, import.meta.url))) return next();
        if (!deck[1]) return res.writeHead(307, { location: `${path}/` }).end();
        req.url = `${path}index.html${query ? `?${query}` : ''}`;
        next();
      });
    },
    // 書き出したページからリンクしていない資料、絵、動画を外す。draft のものが公開されないようにする
    'astro:build:done': async ({ dir, logger }) => {
      const pages = ['index.html', 'slides/index.html', 'demos/index.html', 'works/index.html'].map((f) => new URL(f, dir)).filter((f) => existsSync(f));
      const html = (await Promise.all(pages.map((f) => readFile(f, 'utf8')))).join('');
      for (const [folder, end] of [['media', ''], ['slides', '/']]) {
        if (!existsSync(new URL(`${folder}/`, dir))) continue;
        for (const f of await readdir(new URL(`${folder}/`, dir), { withFileTypes: true })) {
          if ((folder === 'slides' && !f.isDirectory()) || html.includes(`"/${folder}/${f.name}${end}"`)) continue;
          await rm(new URL(`${folder}/${f.name}`, dir), { recursive: true });
          logger.info(`公開しないため外した: ${folder}/${f.name}`);
        }
      }
    },
  },
};

export default defineConfig({ site: 'https://www.ckazu.dev', devToolbar: { enabled: false }, integrations: [publicFiles] });
