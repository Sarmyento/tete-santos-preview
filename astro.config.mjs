// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { copyFile, readdir } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Cada rota sai como `rota.html` e `rota/index.html`: a Cloudflare Pages responde 200 com e sem
 * barra, sem redirect. Não trocar por `build.format: 'file'`: o navegador de quem já visitou
 * guardou o antigo 308 para a barra, e o redirect inverso vira loop.
 */
const bothUrlForms = {
  name: 'both-url-forms',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const dist = fileURLToPath(dir);
      for (const file of await readdir(dist, { recursive: true })) {
        if (basename(file) !== 'index.html' || dirname(file) === '.') continue;
        await copyFile(join(dist, file), join(dist, `${dirname(file)}.html`));
      }
    },
  },
};

const previewSite = 'https://sarmyento.github.io/tete-santos-preview';
const previewBase = '/tete-santos-preview/';
const isPreviewBuild = process.env.PUBLIC_DEPLOY_TARGET === 'github-pages';

/** @type {import('astro/config').SiteConfig} */
const siteUrl = process.env.PUBLIC_SITE_URL ?? (isPreviewBuild ? previewSite : 'https://tetesantos.com.br');
const base = process.env.PUBLIC_BASE_PATH ?? (isPreviewBuild ? previewBase : undefined);

export default defineConfig({
  site: siteUrl,
  base,
  trailingSlash: 'never',
  integrations: [sitemap(), bothUrlForms],
  build: {
    assets: '_astro',
    // CSS total ~6 KiB: inline evita cadeia crítica de 2 requests render-blocking no Lighthouse
    inlineStylesheets: 'always',
  },
  vite: {
    css: {
      devSourcemap: true,
    },
  },
});
