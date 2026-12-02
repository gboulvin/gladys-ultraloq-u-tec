// -----------------------------------------------------------------------------
// Device type: SMART LOCK (Ultraloq).
//
// One Gladys device per lock of the U-tec account. The external id is built
// from the id U-tec gives the lock, never from its (renamable) label.
// Features: lock (binary, 1 = locked, controllable) and battery (percent).
// Scene triggers fired from the polls: lock_state_changed, lock_offline.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { LOCK_STATES } from '../utec.js';

const DEVICE_TYPE = 'lock';
const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = { LOCK: 'lock', BATTERY: 'battery' };
export const LOCK_STATE_CHANGED_TRIGGER = 'lock_state_changed';
export const LOCK_OFFLINE_TRIGGER = 'lock_offline';
export const SCENE_TRIGGER_KEYS = [LOCK_STATE_CHANGED_TRIGGER, LOCK_OFFLINE_TRIGGER];

// In-memory view of the account's locks, keyed by U-tec id:
// { id, name, model, lockState, online }.
export const locks = new Map();

export function setLocks(list) {
  const seen = new Set(list.map((lock) => lock.id));
  for (const id of [...locks.keys()]) {
    if (!seen.has(id)) locks.delete(id);
  }
  for (const lock of list) {
    locks.set(lock.id, { lockState: null, online: true, ...locks.get(lock.id), ...lock });
  }
}

export function deviceExternalId(gladys, platformId) {
  return gladys.externalIds(DEVICE_TYPE, platformId).device;
}

/** Find the lock of a Gladys device (or device external_id). */
export function findLock(gladys, externalId) {
  return [...locks.values()].find((lock) => deviceExternalId(gladys, lock.id) === externalId);
}

export function buildDevice(gladys, lock) {
  const ids = gladys.externalIds(DEVICE_TYPE, lock.id);
  return {
    name: lock.name,
    external_id: ids.device,
    // Polled once a minute at most; the config interval skips polls (createPoller).
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Lock',
        external_id: ids.feature(FEATURE.LOCK),
        category: DEVICE_FEATURE_CATEGORIES.LOCK,
        type: DEVICE_FEATURE_TYPES.LOCK.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        name: 'Battery',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

const stateValue = (lockState) => (lockState === LOCK_STATES.LOCKED ? 1 : 0);

/**
 * Read a lock, publish its states and fire the scene events of what changed
 * since the previous read (never on the very first read).
 */
export async function refreshLock(gladys, client, lock) {
  const reading = await client.query(lock.id);
  const ids = gladys.externalIds(DEVICE_TYPE, lock.id);
  const previous = { lockState: lock.lockState, online: lock.online, known: lock.known };

  lock.online = reading.online;
  if (reading.lockState) lock.lockState = reading.lockState;
  lock.known = true;

  // A jammed bolt is neither locked nor unlocked: no state is published.
  if (reading.lockState && reading.lockState !== LOCK_STATES.JAMMED) {
    await gladys.publishState(ids.feature(FEATURE.LOCK), stateValue(reading.lockState));
  }
  if (reading.battery !== null) {
    await gladys.publishState(ids.feature(FEATURE.BATTERY), reading.battery);
  }

  if (previous.known) {
    if (reading.lockState && reading.lockState !== previous.lockState) {
      logger.info(`${lock.name}: ${previous.lockState} -> ${reading.lockState}`);
      await gladys.publishSceneEvent(LOCK_STATE_CHANGED_TRIGGER, {
        device: ids.device,
        state: reading.lockState,
        device_name: lock.name,
      });
    }
    if (previous.online && !reading.online) {
      await gladys.publishSceneEvent(LOCK_OFFLINE_TRIGGER, {
        device: ids.device,
        device_name: lock.name,
      });
    }
  }
  return lock;
}

/**
 * Lock or unlock. The cloud confirmation is what is published (feedback), and
 * no scene event is fired: a scene must not loop through its own action.
 */
export async function commandLock(gladys, client, lock, command) {
  await client.command(lock.id, command);
  lock.lockState = command === 'lock' ? LOCK_STATES.LOCKED : LOCK_STATES.UNLOCKED;
  const ids = gladys.externalIds(DEVICE_TYPE, lock.id);
  await gladys.publishState(ids.feature(FEATURE.LOCK), stateValue(lock.lockState));
}
