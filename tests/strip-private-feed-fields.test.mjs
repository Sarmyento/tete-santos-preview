// node --test tests/strip-private-feed-fields.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(root, 'scripts', 'strip-private-feed-fields.mjs');
const MARKER = '<!-- copia-publica -->';

const feed = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<listings>',
  '  <listing>',
  '    <id>T1</id>',
  '    <own>true</own>',
  '    <owner>fica</owner>',
  '  </listing>',
  '  <listing><id>T2</id><own>false</own></listing>',
  '  <listing><id>T3</id><own/></listing>',
  '  <listing><id>T4</id><own /></listing>',
  '  <listing><id>T5</id><own></own></listing>',
  '</listings>',
  '',
].join('\n');

function sandbox(t, files) {
  const dir = mkdtempSync(join(tmpdir(), 'feed-own-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content, 'utf8');
  }
  return dir;
}

const run = (cwd) => spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
const read = (dir, path) => readFileSync(join(dir, path), 'utf8');

test('postbuild está ligado no package.json', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.postbuild, 'node scripts/strip-private-feed-fields.mjs');
});

test('remove own de todo listings*.xml em dist e grava a marca', (t) => {
  const published = ['dist/data/listings.xml', 'dist/client/data/listings-mock.xml'];
  const dir = sandbox(t, {
    [published[0]]: feed,
    [published[1]]: feed,
    'public/data/listings.xml': feed,
  });

  const result = run(dir);
  assert.equal(result.status, 0, result.stderr);

  for (const path of published) {
    const out = read(dir, path);
    assert.doesNotMatch(out, /<\/?own(?![\w])/);
    assert.ok(out.startsWith(`<?xml version="1.0" encoding="UTF-8"?>\n${MARKER}\n<listings>`), out);
    assert.equal(out.match(/<listing>/g).length, 5);
    assert.match(out, /<owner>fica<\/owner>/);
    assert.match(out, /<id>T5<\/id>/);
  }
  assert.equal(read(dir, 'public/data/listings.xml'), feed, 'public/ não pode mudar');
});

test('é idempotente', (t) => {
  const dir = sandbox(t, { 'dist/data/listings.xml': feed });
  assert.equal(run(dir).status, 0);
  const first = read(dir, 'dist/data/listings.xml');
  assert.equal(run(dir).status, 0);
  assert.equal(read(dir, 'dist/data/listings.xml'), first);
});

test('feed sem own só ganha a marca', (t) => {
  const plain = '<?xml version="1.0"?>\n<listings>\n  <listing><id>T1</id></listing>\n</listings>\n';
  const dir = sandbox(t, { 'dist/data/listings.xml': plain });
  assert.equal(run(dir).status, 0);
  assert.equal(read(dir, 'dist/data/listings.xml'), plain.replace('\n', `\n${MARKER}\n`));
});

test('sem declaração XML a marca vai no início', (t) => {
  const dir = sandbox(t, { 'dist/data/listings.xml': '<listings></listings>' });
  assert.equal(run(dir).status, 0);
  assert.equal(read(dir, 'dist/data/listings.xml'), `${MARKER}\n<listings></listings>`);
});

test('sai com 1 se sobrar <own', (t) => {
  const broken = '<?xml version="1.0"?>\n<listings><listing><own>true</listing></listings>';
  const dir = sandbox(t, { 'dist/data/listings.xml': broken });
  assert.equal(run(dir).status, 1);
});

test('sai com 1 se não achar XML em dist (nada foi conferido)', (t) => {
  const dir = sandbox(t, { 'public/data/listings.xml': feed });
  assert.equal(run(dir).status, 1);
});
