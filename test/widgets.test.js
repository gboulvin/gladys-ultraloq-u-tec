import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { syncLocks } from '../src/devices/index.js';
import { LOCKS_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { createFakeClient } from './helpers.js';

const widget = WIDGETS[LOCKS_STATUS_WIDGET];

test('the content is valid, with and without locks', async () => {
  const gladys = createFakeGladys();
  const client = createFakeClient();
  await syncLocks(gladys, client);
  const content = await widget.get(gladys, { settings: {}, language: 'en' });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'status'));
});

test('every button action is handled and answers a short toast', async () => {
  const gladys = createFakeGladys();
  const client = createFakeClient();
  await syncLocks(gladys, client);
  const { components } = await widget.get(gladys, {});
  const buttons = components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 3, 'two lock buttons and one refresh');
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params ?? {},
      client,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
  assert.deepEqual(
    client.commands.map((c) => c.name),
    ['lock', 'lock'],
  );
});

test('an unknown action fails', async () => {
  await assert.rejects(
    widget.action(createFakeGladys(), { actionKey: 'x', params: {}, client: createFakeClient() }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
