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
