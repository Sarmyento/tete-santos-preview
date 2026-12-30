// node --test tests/assert-feed-not-published.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(root, 'scripts', 'assert-feed-not-published.mjs');

function run(t, files) {
  const dir = mkdtempSync(join(tmpdir(), 'feed-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of files) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), '<listings></listings>', 'utf8');
  }
  return spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' }).status;
}

test('postbuild está ligado no package.json', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.postbuild, 'node scripts/assert-feed-not-published.mjs');
});

test('passa sem feed em dist/', (t) => {
  assert.equal(run(t, ['dist/index.html', '.cache/listings.xml']), 0);
});

test('falha com feed ou mock em dist/', (t) => {
  assert.equal(run(t, ['dist/data/listings.xml']), 1);
  assert.equal(run(t, ['dist/client/data/listings-mock.xml']), 1);
});

test('falha sem dist/', (t) => {
  assert.equal(run(t, []), 1);
});
