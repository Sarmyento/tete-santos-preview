// node --test tests/listings-own.test.mjs (Node >= 22.18, que lê .ts direto)
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { getListingBySlug, getListings } from '../src/lib/listings.ts';

const previousCwd = process.cwd();
let dir;

before(() => {
  dir = mkdtempSync(join(tmpdir(), 'listings-own-'));
  mkdirSync(join(dir, 'public', 'data'), { recursive: true });
  process.chdir(dir);
});

after(() => {
  process.chdir(previousCwd);
  rmSync(dir, { recursive: true, force: true });
});

function writeFeed(entries) {
  const items = entries.map(
    ([id, price, own = '']) =>
      `<listing><id>${id}</id><price_value>${price}</price_value><featured>true</featured>${own}</listing>`,
  );
  writeFileSync(
    join(dir, 'public', 'data', 'listings.xml'),
    `<listings>${items.join('')}</listings>`,
    'utf8',
  );
}

const ids = (listings) => listings.map((listing) => listing.id);
const OWN = '<own>true</own>';
const PARTNER = '<own>false</own>';

test('próprios primeiro e, em cada grupo, preço decrescente', () => {
  writeFeed([
    ['parceiro-caro', 900, PARTNER],
    ['proprio-barato', 100, OWN],
    ['parceiro-barato', 200, PARTNER],
    ['proprio-caro', 500, OWN],
  ]);
  assert.deepEqual(ids(getListings()), [
    'proprio-caro',
    'proprio-barato',
    'parceiro-caro',
    'parceiro-barato',
  ]);
});

test('destaques com limite pegam os próprios antes dos parceiros', () => {
  writeFeed([
    ['parceiro', 900, PARTNER],
    ['proprio-a', 100, OWN],
    ['proprio-b', 50, OWN],
  ]);
  assert.deepEqual(ids(getListings({ featuredOnly: true, limit: 2 })), ['proprio-a', 'proprio-b']);
});

test('sem own no feed tudo é próprio e a ordem segue o preço', () => {
  writeFeed([
    ['b', 200],
    ['c', 100],
    ['a', 300],
    ['a2', 300],
  ]);
  const listings = getListings();
  assert.deepEqual(ids(listings), ['a', 'a2', 'b', 'c']);
  assert.ok(listings.every((listing) => listing.own === true));
});

test('own vazio conta como próprio', () => {
  writeFeed([['x', 1, '<own/>']]);
  assert.equal(getListingBySlug('x').own, true);
});
