// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js. A failing call throws: it fails this action only.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { commandLock, findLock, locks, refreshLock } from './devices/lock.js';

const logger = createLogger({ name: 'scenes' });

function requireLock(gladys, externalId) {
  const lock = findLock(gladys, externalId);
  if (!lock) throw new Error(`Unknown lock: ${externalId}`);
  return lock;
}

export const SCENE_ACTIONS = {
  async lock_door(gladys, { fields, client }) {
    logger.info(`Scene action lock_door <- ${fields.device}`);
    await commandLock(gladys, client, requireLock(gladys, fields.device), 'lock');
    return { locked: true };
  },

  async unlock_door(gladys, { fields, client }) {
    logger.info(`Scene action unlock_door <- ${fields.device}`);
    await commandLock(gladys, client, requireLock(gladys, fields.device), 'unlock');
    return { locked: false };
  },

  async refresh_locks(gladys, { client }) {
    let refreshed = 0;
    for (const lock of locks.values()) {
      await refreshLock(gladys, client, lock);
      refreshed += 1;
    }
    return { refreshed };
  },
};
