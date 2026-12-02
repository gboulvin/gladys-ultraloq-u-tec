import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings and keeps the tokens', () => {
  const config = normalizeConfig({ poll_frequency: '600', access_token: 'abc' });
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.access_token, 'abc');
});

test('normalizeConfig falls back to the default for an invalid interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'x' }).poll_frequency, 300);
});
