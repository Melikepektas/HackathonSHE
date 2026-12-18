/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errKey } from '../src/services/supabaseApi.ts';

test('service errors become i18n keys, never raw technical text', () => {
  const warn = console.warn;
  console.warn = () => {};
  try {
    assert.equal(errKey({ message: 'errors.soldOut' }), 'errors.soldOut');
    assert.equal(errKey({ message: 'P0001: errors.invalidTransition' }), 'errors.invalidTransition');
    assert.equal(errKey({ message: 'Invalid login credentials' }), 'auth.errors.invalidCredentials');
    assert.equal(errKey({ message: 'TypeError: Network request failed' }), 'errors.network');
    assert.equal(errKey({ message: 'duplicate key value violates unique constraint "x"' }), 'errors.unknown');
    assert.equal(errKey(null), 'errors.unknown');
  } finally {
    console.warn = warn;
  }
});

test('every error key used by services and SQL exists in both languages', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const { en } = await import('../src/i18n/en.ts');
  const { tr } = await import('../src/i18n/tr.ts');
  const files = [
    ...readdirSync('src/services').filter((f) => f.includes('.')).map((f) => `src/services/${f}`),
    ...readdirSync('src/algorithms').filter((f) => f.includes('.')).map((f) => `src/algorithms/${f}`),
    ...readdirSync('supabase/migrations').map((f) => `supabase/migrations/${f}`),
  ];
  const keys = new Set<string>();
  for (const f of files) {
    for (const m of readFileSync(f, 'utf8').matchAll(/['"`]((?:auth\.|profile\.)?errors\.[a-zA-Z]+)['"`:]/g)) keys.add(m[1]);
  }
  const lookup = (dict: unknown, key: string) =>
    key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), dict);
  assert.ok(keys.size > 10);
  for (const key of keys) {
    assert.equal(typeof lookup(en, key), 'string', `missing in en: ${key}`);
    assert.equal(typeof lookup(tr, key), 'string', `missing in tr: ${key}`);
  }
});
