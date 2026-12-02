// -----------------------------------------------------------------------------
// Dashboard widget: the state of the locks, with a "lock" shortcut for each
// and a refresh button. Unlocking is deliberately not offered from a
// dashboard, which can hang on a public wall.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { LOCK_STATES } from './utec.js';
import { commandLock, locks, refreshLock } from './devices/lock.js';

const logger = createLogger({ name: 'widgets' });

export const LOCKS_STATUS_WIDGET = 'locks_status';
// One button action per lock (keys must be unique within a content).
// Action keys match ^[a-z0-9_]{2,32}$: derive one from the lock id.
const lockActionKey = (lock) =>
  `${WIDGET_ACTIONS.LOCK_PREFIX}${lock.id.toLowerCase().replace(/[^a-z0-9_]/g, '_')}`.slice(0, 32);

export const WIDGET_ACTIONS = { LOCK_PREFIX: 'lock_', REFRESH: 'refresh' };

const STATE_LABELS = {
  [LOCK_STATES.LOCKED]: {
    value: { en: 'Locked', fr: 'Verrouillée', de: 'Verriegelt', es: 'Cerrada' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [LOCK_STATES.UNLOCKED]: {
    value: { en: 'Unlocked', fr: 'Déverrouillée', de: 'Entriegelt', es: 'Abierta' },
    color: WIDGET_COLORS.WARNING,
  },
  [LOCK_STATES.JAMMED]: {
    value: { en: 'Jammed', fr: 'Bloquée', de: 'Blockiert', es: 'Atascada' },
    color: WIDGET_COLORS.DANGER,
  },
};
const OFFLINE = {
  value: { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' },
  color: WIDGET_COLORS.DANGER,
};
const UNKNOWN = {
  value: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
  color: WIDGET_COLORS.NEUTRAL,
};

export const WIDGETS = {
  [LOCKS_STATUS_WIDGET]: {
    async get() {
      logger.debug(`onWidgetGet <- ${LOCKS_STATUS_WIDGET}`);
      const list = [...locks.values()];
      const components = [];
      if (list.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No lock found. Connect your U-tec account in the configuration.',
            fr: 'Aucune serrure. Connectez votre compte U-tec dans la configuration.',
            de: 'Kein Schloss gefunden. Verbinden Sie Ihr U-tec-Konto in der Konfiguration.',
            es: 'Ninguna cerradura. Conecte su cuenta U-tec en la configuración.',
          },
        });
      } else {
        components.push({
          type: 'status',
          items: list.map((lock) => ({
            label: lock.name,
            icon: 'lock',
            ...(lock.online ? (STATE_LABELS[lock.lockState] ?? UNKNOWN) : OFFLINE),
          })),
        });
        for (const lock of list) {
          components.push({
            type: 'button',
            label: {
              en: `Lock ${lock.name}`,
              fr: `Verrouiller ${lock.name}`,
              de: `${lock.name} verriegeln`,
              es: `Cerrar ${lock.name}`,
            },
            icon: 'lock',
            style: 'secondary',
            // Params are declared here and sent back as-is.
            action: { key: lockActionKey(lock) },
          });
        }
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: WIDGET_ACTIONS.REFRESH },
      });
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, client }) {
      logger.info(`onWidgetAction <- ${LOCKS_STATUS_WIDGET}.${actionKey}`);
      if (actionKey.startsWith(WIDGET_ACTIONS.LOCK_PREFIX)) {
        const lock = [...locks.values()].find((l) => lockActionKey(l) === actionKey);
        if (!lock) throw new Error('Unknown lock');
        await commandLock(gladys, client, lock, 'lock');
        return {
          en: `${lock.name} is locked.`,
          fr: `${lock.name} est verrouillée.`,
          de: `${lock.name} ist verriegelt.`,
          es: `${lock.name} está cerrada.`,
        };
      }
      if (actionKey === WIDGET_ACTIONS.REFRESH) {
        for (const lock of locks.values()) {
          await refreshLock(gladys, client, lock);
        }
        return {
          en: 'Locks refreshed.',
          fr: 'Serrures rafraîchies.',
          de: 'Schlösser aktualisiert.',
          es: 'Cerraduras actualizadas.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

// Nudge the core to re-pull the widgets now instead of waiting for the TTL.
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
