import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { syncLocks } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createFakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declared = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

async function setup() {
  const gladys = createFakeGladys();
  const client = createFakeClient();
  await syncLocks(gladys, client);
  return { gladys, client, device: gladys.externalIds('lock', 'L1').device };
}

test('lock_door and unlock_door command the lock and return declared outputs', async () => {
  const { gladys, client, device } = await setup();
  const locked = await SCENE_ACTIONS.lock_door(gladys, { fields: { device }, client });
  const unlocked = await SCENE_ACTIONS.unlock_door(gladys, { fields: { device }, client });
  assert.deepEqual(
    client.commands.map((c) => c.name),
    ['lock', 'unlock'],
  );
  assert.deepEqual(locked, { locked: true });
  assert.deepEqual(unlocked, { locked: false });
  assert.deepEqual(Object.keys(locked), declared('lock_door'));
});

test('an unknown lock fails the action', async () => {
  const { gladys, client } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.lock_door(gladys, { fields: { device: 'x' }, client }),
    /Unknown lock/,
  );
});

test('refresh_locks reads every lock', async () => {
  const { gladys, client } = await setup();
  const outputs = await SCENE_ACTIONS.refresh_locks(gladys, { client });
  assert.deepEqual(outputs, { refreshed: 2 });
  assert.deepEqual(Object.keys(outputs), declared('refresh_locks'));
});
