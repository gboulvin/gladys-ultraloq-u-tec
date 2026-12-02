// -----------------------------------------------------------------------------
// Device registry: the locks of the U-tec account, discovered from the cloud.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { buildDevice, findLock, locks, refreshLock, setLocks, SCENE_TRIGGER_KEYS } from './lock.js';

export { SCENE_TRIGGER_KEYS };

/** Ask U-tec for the locks, remember them, return the discovery payload. */
export async function syncLocks(gladys, client) {
  setLocks(await client.discover());
  return [...locks.values()].map((lock) => buildDevice(gladys, lock));
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher, applying the refresh interval of the config
 * (`poll_frequency`, seconds) by skipping the polls in between. Resolves
 * `true` when the lock was read, `false` when skipped. A failed read is
 * retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, client, device, config) {
    const lock = findLock(gladys, device.external_id);
    if (!lock) return false;
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await refreshLock(gladys, client, lock);
    lastReads.set(device.external_id, now);
    return true;
  };
}
