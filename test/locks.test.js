import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createPoller, syncLocks } from '../src/devices/index.js';
import {
  LOCK_STATE_CHANGED_TRIGGER,
  LOCK_OFFLINE_TRIGGER,
  FEATURE,
  findLock,
  locks,
} from '../src/devices/lock.js';
import { commandLock, refreshLock } from '../src/devices/lock.js';
import { createFakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('Gladys accepts the discovery payload and features are complete', async () => {
  const gladys = createFakeGladys();
  const devices = await syncLocks(gladys, createFakeClient());
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} misses ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('external ids come from the U-tec id, not the name', async () => {
  const gladys = createFakeGladys();
  const [first] = await syncLocks(gladys, createFakeClient());
  assert.equal(first.external_id, gladys.externalIds('lock', 'L1').device);
});

test('the first read publishes states without events, later changes fire them', async () => {
  const gladys = createFakeGladys();
  const client = createFakeClient();
  await syncLocks(gladys, client);
  const lock = locks.get('L1');
  await refreshLock(gladys, client, lock);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  const ids = gladys.externalIds('lock', 'L1');
  const states = gladys.fake.states;
  assert.ok(
    states.some((s) => s.device_feature_external_id === ids.feature(FEATURE.LOCK) && s.state === 1),
  );
  assert.ok(
    states.some(
      (s) => s.device_feature_external_id === ids.feature(FEATURE.BATTERY) && s.state === 80,
    ),
  );

  client.readings.L1 = { lockState: 'unlocked' };
  await refreshLock(gladys, client, lock);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, LOCK_STATE_CHANGED_TRIGGER);
  assert.deepEqual(event.data, {
    device: ids.device,
    state: 'unlocked',
    device_name: 'Front door',
  });

  client.readings.L1 = { lockState: 'unlocked', online: false };
  await refreshLock(gladys, client, lock);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, LOCK_OFFLINE_TRIGGER);
});

test('event data only carries keys the triggers declare', async () => {
  const gladys = createFakeGladys();
  const client = createFakeClient();
  await syncLocks(gladys, client);
  const lock = locks.get('L2');
  await refreshLock(gladys, client, lock);
  client.readings.L2 = { lockState: 'jammed', online: false };
  await refreshLock(gladys, client, lock);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${key}.${k}`);
  }
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('a command sends the order, publishes the feedback and fires no event', async () => {
  const gladys = createFakeGladys();
  const client = createFakeClient();
  await syncLocks(gladys, client);
  const lock = findLock(gladys, gladys.externalIds('lock', 'L1').device);
  await commandLock(gladys, client, lock, 'unlock');
  assert.deepEqual(client.commands, [{ id: 'L1', name: 'unlock' }]);
  assert.equal(gladys.fake.states.at(-1).state, 0);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('the poller applies the configured interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const client = createFakeClient();
  await syncLocks(gladys, client);
  const poll = createPoller();
  const device = { external_id: gladys.externalIds('lock', 'L1').device };
  const config = { poll_frequency: 300 };
  assert.equal(await poll(gladys, client, device, config), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, client, device, config), false);
  t.mock.timers.tick(240_000);
  assert.equal(await poll(gladys, client, device, config), true);
  assert.equal(await poll(gladys, client, { external_id: 'nope' }, config), false);
});
