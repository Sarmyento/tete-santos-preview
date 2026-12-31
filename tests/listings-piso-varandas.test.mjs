// node --test tests/listings-piso-varandas.test.mjs (Node >= 22.18, que lê .ts direto)
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { detalhesDoImovel, getListings } from '../src/lib/listings.ts';

const previousCwd = process.cwd();
let dir;

before(() => {
  dir = mkdtempSync(join(tmpdir(), 'listings-piso-'));
  mkdirSync(join(dir, '.cache'), { recursive: true });
  process.chdir(dir);
});

after(() => {
  process.chdir(previousCwd);
  rmSync(dir, { recursive: true, force: true });
});

function detalhes(marcas) {
  writeFileSync(join(dir, '.cache', 'listings.xml'), `<listings><listing><id>ZZ001</id>${marcas}</listing></listings>`, 'utf8');
  return detalhesDoImovel(getListings()[0]);
}

test('piso com as entidades XML decodificadas e varandas no plural', () => {
  assert.deepEqual(
    detalhes('<floor_type>Porcelanato &amp; taco d&apos;oeste &quot;A&quot; &lt;novo&gt;</floor_type><balconies>2</balconies>'),
    ['Piso: Porcelanato & taco d\'oeste "A" <novo>', '2 varandas'],
  );
});

test('entidade escrita como texto não é decodificada duas vezes', () => {
  assert.deepEqual(detalhes('<floor_type>A &amp;lt; B</floor_type>'), ['Piso: A &lt; B']);
});

test('uma varanda, sem piso', () => {
  assert.deepEqual(detalhes('<balconies>1</balconies>'), ['Varanda']);
});

test('sem as marcas, nada é mostrado', () => {
  assert.deepEqual(detalhes(''), []);
});
