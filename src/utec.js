// -----------------------------------------------------------------------------
// U-tec cloud client (Uhome open API).
//
// Every call is a POST on one endpoint, with a Google-Smart-Home-like envelope
// { header: { namespace, name, messageID, payloadVersion }, payload }. The
// access token is an OAuth2 bearer token; it is refreshed once on a 401.
// Tokens are never logged.
// -----------------------------------------------------------------------------

import { randomUUID } from 'node:crypto';

export const API_URL = 'https://api.u-tec.com/action';
export const AUTHORIZE_URL = 'https://oauth.u-tec.com/authorize';
export const TOKEN_URL = 'https://oauth.u-tec.com/token';
export const OAUTH_SCOPE = 'openapi';

export const LOCK_STATES = { LOCKED: 'locked', UNLOCKED: 'unlocked', JAMMED: 'jammed' };

const REQUEST_TIMEOUT_MS = 10_000;

export class UtecAuthError extends Error {}

/**
 * Exchange an authorization code, or a refresh token, for tokens.
 * Resolves { access_token, refresh_token, expires_at (ms) }.
 */
export async function requestTokens({ clientId, clientSecret, fetchImpl = fetch, ...grant }) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    ...grant,
  });
  const response = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new UtecAuthError(`Token request refused (HTTP ${response.status})`);
  }
  const json = await response.json();
  if (!json.access_token) {
    throw new UtecAuthError('Token response without access_token');
  }
  return {
    access_token: json.access_token,
    refresh_token: json.refresh_token,
    expires_at: Date.now() + Number(json.expires_in ?? 3600) * 1000,
  };
}

/** Normalize a lock state reported by the cloud. */
export function parseLockState(value) {
  const state = String(value ?? '').toLowerCase();
  return Object.values(LOCK_STATES).includes(state) ? state : null;
}

/**
 * Battery level as a percentage. The API reports either a percentage or a
 * 1..5 level scale: small values are read as levels.
 */
export function parseBattery(value) {
  const level = Number(value);
  if (!Number.isFinite(level) || level < 0) {
    return null;
  }
  return Math.min(100, level <= 5 ? level * 20 : level);
}

/**
 * @param {object} options
 * @param {() => {access_token?: string, refresh_token?: string, client_id?: string, client_secret?: string}} options.getConfig
 * @param {(tokens: object) => Promise<void>|void} options.saveTokens persist refreshed tokens
 * @param {typeof fetch} [options.fetchImpl]
 */
export function createUtecClient({ getConfig, saveTokens, fetchImpl = fetch }) {
  async function refresh() {
    const config = getConfig();
    if (!config.refresh_token) {
      throw new UtecAuthError('No refresh token, the account must be connected again');
    }
    const tokens = await requestTokens({
      clientId: config.client_id,
      clientSecret: config.client_secret,
      fetchImpl,
      grant_type: 'refresh_token',
      refresh_token: config.refresh_token,
    });
    // Providers may omit the refresh token on refresh: keep the previous one.
    await saveTokens({ ...tokens, refresh_token: tokens.refresh_token ?? config.refresh_token });
  }

  async function send(name, payload, namespace) {
    const response = await fetchImpl(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${getConfig().access_token}`,
      },
      body: JSON.stringify({
        header: { namespace, name, messageID: randomUUID(), payloadVersion: '1' },
        payload,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return response;
  }

  async function call(name, payload = {}, namespace = 'Uhome.Device') {
    if (!getConfig().access_token) {
      throw new UtecAuthError('Not connected to U-tec');
    }
    let response = await send(name, payload, namespace);
    if (response.status === 401) {
      await refresh();
      response = await send(name, payload, namespace);
    }
    if (response.status === 401 || response.status === 403) {
      throw new UtecAuthError(`U-tec refused the credentials (HTTP ${response.status})`);
    }
    if (!response.ok) {
      throw new Error(`U-tec API error (HTTP ${response.status})`);
    }
    const json = await response.json();
    if (json.payload?.error) {
      throw new Error(`U-tec API error: ${json.payload.error.code ?? 'unknown'}`);
    }
    return json.payload ?? {};
  }

  return {
    /** The locks of the account: [{ id, name, model }]. */
    async discover() {
      const { devices = [] } = await call('Discovery');
      return devices
        .filter((d) => /lock/i.test(d.category ?? ''))
        .map((d) => ({
          id: String(d.id),
          name: d.name ?? String(d.id),
          model: d.deviceInfo?.model,
        }));
    },

    /** Current state of one lock: { lockState, battery, online }. */
    async query(id) {
      const { devices = [] } = await call('Query', { devices: [{ id }] });
      const device = devices.find((d) => String(d.id) === String(id));
      if (!device) {
        throw new Error(`Lock ${id} not returned by U-tec`);
      }
      const states = device.states ?? [];
      const valueOf = (capability, name) =>
        states.find((s) => s.capability === capability && s.name === name)?.value;
      return {
        lockState: parseLockState(valueOf('st.lock', 'lockState')),
        battery: parseBattery(valueOf('st.batteryLevel', 'level')),
        online: String(valueOf('st.healthCheck', 'status') ?? 'online').toLowerCase() !== 'offline',
      };
    },

    /** Send `lock` or `unlock`. */
    async command(id, name) {
      await call('Command', { devices: [{ id, command: { capability: 'st.lock', name } }] });
    },
  };
}
