import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createUtecClient, parseBattery, parseLockState, UtecAuthError } from '../src/utec.js';

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

test('parseLockState and parseBattery normalize the cloud values', () => {
  assert.equal(parseLockState('Locked'), 'locked');
  assert.equal(parseLockState('weird'), null);
  assert.equal(parseBattery(4), 80);
  assert.equal(parseBattery(55), 55);
  assert.equal(parseBattery('x'), null);
});

test('discover keeps the locks, query reads the capabilities', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ init, body });
    if (body.header.name === 'Discovery') {
      return reply(200, {
        payload: {
          devices: [
            { id: 'L1', name: 'Door', category: 'SmartLock' },
            { id: 'P1', name: 'Plug', category: 'SmartPlug' },
          ],
        },
      });
    }
    return reply(200, {
      payload: {
        devices: [
          {
            id: 'L1',
            states: [
              { capability: 'st.lock', name: 'lockState', value: 'unlocked' },
              { capability: 'st.batteryLevel', name: 'level', value: 3 },
              { capability: 'st.healthCheck', name: 'status', value: 'offline' },
            ],
          },
        ],
      },
    });
  };
  const client = createUtecClient({ getConfig: () => ({ access_token: 't' }), fetchImpl });
  assert.deepEqual(await client.discover(), [{ id: 'L1', name: 'Door', model: undefined }]);
  assert.deepEqual(await client.query('L1'), { lockState: 'unlocked', battery: 60, online: false });
  assert.equal(calls[0].init.headers.authorization, 'Bearer t');
});

test('command sends the st.lock capability', async () => {
  let body;
  const fetchImpl = async (url, init) => {
    body = JSON.parse(init.body);
    return reply(200, { payload: {} });
  };
  const client = createUtecClient({ getConfig: () => ({ access_token: 't' }), fetchImpl });
  await client.command('L1', 'unlock');
  assert.deepEqual(body.payload.devices[0].command, { capability: 'st.lock', name: 'unlock' });
});

test('a 401 refreshes the token once and retries', async () => {
  let config = { access_token: 'old', refresh_token: 'r', client_id: 'c', client_secret: 's' };
  const seen = [];
  const fetchImpl = async (url, init) => {
    if (String(url).includes('/token')) {
      return reply(200, { access_token: 'new', expires_in: 60 });
    }
    seen.push(init.headers.authorization);
    return seen.length === 1 ? reply(401, {}) : reply(200, { payload: { devices: [] } });
  };
  const client = createUtecClient({
    getConfig: () => config,
    saveTokens: (tokens) => {
      config = { ...config, ...tokens };
    },
    fetchImpl,
  });
  await client.discover();
  assert.deepEqual(seen, ['Bearer old', 'Bearer new']);
  assert.equal(config.refresh_token, 'r', 'the previous refresh token is kept');
});

test('without a token, the client refuses to call', async () => {
  const client = createUtecClient({ getConfig: () => ({}), fetchImpl: async () => assert.fail() });
  await assert.rejects(client.discover(), UtecAuthError);
});
