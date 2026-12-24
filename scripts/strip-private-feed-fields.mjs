// Postbuild: o build lê o feed completo, mas a cópia publicada em dist/ não pode levar o
// campo <own>. Roda sobre todo listings*.xml de dist/ e nunca toca em public/.
// Falha (código 1) se sobrar <own ou se não houver XML para conferir.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MARKER = '<!-- copia-publica -->';

// A forma vazia sai antes: <own /> também casaria como abertura do elemento com conteúdo.
const EMPTY_ELEMENT = /(?:\r?\n[ \t]*)?<own(?:\s[^<>]*)?\/>/gi;
const FULL_ELEMENT = /(?:\r?\n[ \t]*)?<own(?:\s[^<>]*)?>[\s\S]*?<\/own\s*>/gi;
const LEFTOVER = /<\/?own(?=[\s/>]|$)/i;
const XML_DECLARATION = /^\uFEFF?<\?xml[^>]*\?>/;

function findFeeds(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true, recursive: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  return entries
    .filter((entry) => entry.isFile() && /^listings.*\.xml$/i.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

function addMarker(xml) {
  if (xml.includes(MARKER)) return xml;
  return XML_DECLARATION.test(xml)
    ? xml.replace(XML_DECLARATION, (declaration) => `${declaration}\n${MARKER}`)
    : `${MARKER}\n${xml}`;
}

const feeds = findFeeds(resolve(process.cwd(), 'dist'));
if (!feeds.length) {
  console.error('[strip-feed] nenhum listings*.xml em dist/; nada foi conferido.');
  process.exitCode = 1;
}

for (const path of feeds) {
  const xml = readFileSync(path, 'utf8').replace(EMPTY_ELEMENT, '').replace(FULL_ELEMENT, '');
  writeFileSync(path, addMarker(xml), 'utf8');
  if (LEFTOVER.test(xml)) {
    console.error(`[strip-feed] sobrou <own em ${path}; publicação abortada.`);
    process.exitCode = 1;
  } else {
    console.log(`[strip-feed] cópia pública limpa: ${path}`);
  }
}
