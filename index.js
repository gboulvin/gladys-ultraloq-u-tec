// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration "Ultraloq (U-tec)".
//
// SDK wiring only: the logic lives in src/. The handlers are registered BEFORE
// connect(). The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { randomUUID } from 'node:crypto';
import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createPoller, syncLocks } from './src/devices/index.js';
import { commandLock, findLock } from './src/devices/lock.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import {
  AUTHORIZE_URL,
  OAUTH_SCOPE,
  UtecAuthError,
  createUtecClient,
  requestTokens,
} from './src/utec.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded), tokens included.
let config = normalizeConfig();

const client = createUtecClient({
  getConfig: () => config,
  // Tokens are stored as config keys outside the config_schema.
  async saveTokens(tokens) {
    config = { ...config, ...tokens };
    await gladys.setConfig(tokens);
  },
});

const MESSAGES = {
  notConnected: {
    en: 'Connect your U-tec account in the configuration.',
    fr: 'Connectez votre compte U-tec dans la configuration.',
    de: 'Verbinden Sie Ihr U-tec-Konto in der Konfiguration.',
    es: 'Conecte su cuenta U-tec en la configuración.',
  },
  authFailed: {
    en: 'U-tec refused the connection, connect the account again.',
    fr: 'U-tec a refusé la connexion, reconnectez le compte.',
    de: 'U-tec hat die Verbindung abgelehnt, verbinden Sie das Konto erneut.',
    es: 'U-tec rechazó la conexión, vuelva a conectar la cuenta.',
  },
  failed: {
    en: 'The U-tec cloud could not be reached, check the integration logs.',
    fr: "Le cloud U-tec est injoignable, consultez les logs de l'intégration.",
    de: 'Die U-tec-Cloud ist nicht erreichbar, prüfen Sie die Logs der Integration.',
    es: 'No se puede acceder a la nube de U-tec, consulte los registros.',
  },
};

// Discover the locks and publish them, then report the connection status.
async function publishLocks() {
  if (!config.access_token) {
    await gladys.setConnectionStatus(false, MESSAGES.notConnected);
    return 0;
  }
  try {
    const devices = await syncLocks(gladys, client);
    await gladys.publishDiscoveredDevices(devices);
    await gladys.setConnectionStatus(true);
    return devices.length;
  } catch (err) {
    logger.error('Discovery failed', err.message);
    await gladys
      .setConnectionStatus(
        false,
        err instanceof UtecAuthError ? MESSAGES.authFailed : MESSAGES.failed,
      )
      .catch(() => {});
    throw err;
  }
}

// --- Discovery ---------------------------------------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the locks');
  await publishLocks();
});

// --- Command: lock / unlock from Gladys -------------------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  const lock = findLock(gladys, device.external_id);
  if (!lock) throw new Error(`No command handler for ${device.external_id}`);
  await commandLock(gladys, client, lock, value === 1 ? 'lock' : 'unlock');
});

// --- Polling -----------------------------------------------------------------
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!(await pollDevice(gladys, client, device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// --- Manifest action: test the connection ------------------------------------
gladys.onAction('test_connection', async () => {
  if (!config.access_token) return MESSAGES.notConnected;
  try {
    const count = (await client.discover()).length;
    return {
      en: `Connected: ${count} lock(s) found.`,
      fr: `Connecté : ${count} serrure(s) trouvée(s).`,
      de: `Verbunden: ${count} Schloss/Schlösser gefunden.`,
      es: `Conectado: ${count} cerradura(s) encontrada(s).`,
    };
  } catch (err) {
    logger.error('Connection test failed', err.message);
    return err instanceof UtecAuthError ? MESSAGES.authFailed : MESSAGES.failed;
  }
});

// --- OAuth2 ------------------------------------------------------------------
let oauthState;

gladys.onOAuthAuthorizeUrl(async (key, redirectUri) => {
  oauthState = randomUUID();
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.client_id ?? '',
    redirect_uri: redirectUri,
    scope: OAUTH_SCOPE,
    state: oauthState,
  });
  return `${AUTHORIZE_URL}?${params}`;
});

gladys.onOAuthCallback(async (key, { code, state, redirectUri }) => {
  if (!oauthState || state !== oauthState) throw new Error('state mismatch');
  oauthState = undefined;
  const tokens = await requestTokens({
    clientId: config.client_id,
    clientSecret: config.client_secret,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });
  config = { ...config, ...tokens };
  await gladys.setConfig(tokens);
  await publishLocks();
  refreshWidgets(gladys);
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, client }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, client }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await publishLocks().catch(() => {});
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishLocks();
  } catch (err) {
    logger.error('Post-connection initialization failed', err.message);
  }
  refreshWidgets(gladys);
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Ultraloq (U-tec) integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
