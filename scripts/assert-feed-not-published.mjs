// Postbuild: o feed de imóveis é insumo do build e nunca pode ir ao ar (entregaria a base
// inteira em um único arquivo). Falha (código 1) se houver listings*.xml em dist/.
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dist = resolve(process.cwd(), 'dist');
if (!existsSync(dist)) {
  console.error('[feed] dist/ não existe; nada foi conferido.');
  process.exit(1);
}

const published = readdirSync(dist, { withFileTypes: true, recursive: true })
  .filter((entry) => entry.isFile() && /^listings.*\.xml$/i.test(entry.name))
  .map((entry) => join(entry.parentPath, entry.name));

if (published.length) {
  console.error(`[feed] feed de imóveis em dist/, publicação abortada:\n${published.join('\n')}`);
  process.exit(1);
}
console.log('[feed] nenhum feed publicado em dist/.');
