// Project Orbit — Official Google Workspace OAuth 2.0 Client
// Implements PRD Section 7 (OAuth-First Integrations, Least-Privilege Scopes)

import { google } from 'googleapis';
import crypto from 'crypto';
import { store } from '../db/store.js';
import { TokenVault } from './token-vault.js';

// Calendar only by default. Gmail scopes are RESTRICTED (Google verification + CASA audit);
// opt in with GOOGLE_ENABLE_GMAIL=true once approved.
export function getGoogleScopes(): string[] {
  const scopes = [
    'openid',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/calendar.events'
  ];
  if (process.env.GOOGLE_ENABLE_GMAIL === 'true') {
    scopes.push(
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.send'
    );
  }
  return scopes;
}

const isProd = () => process.env.ORBIT_MODE === 'PRODUCTION_CLOUD';
const hasRealCreds = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

// Short-lived anti-CSRF states -> userId
const pendingStates = new Map<string, { userId: string; expires: number }>();

export class GoogleOAuthManager {
  private static getClient() {
    const clientId = process.env.GOOGLE_CLIENT_ID || 'mock_client_id_2026.apps.googleusercontent.com';
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || 'mock_secret_orbit_2026';
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/api/auth/google/callback';
    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  }

  /** Authorization URL; `state` binds the callback to the requesting user (CSRF protection). */
  static getAuthUrl(userId: string): string {
    const state = crypto.randomBytes(16).toString('hex');
    pendingStates.set(state, { userId, expires: Date.now() + 10 * 60 * 1000 });
    return this.getClient().generateAuthUrl({
      access_type: 'offline',
      scope: getGoogleScopes(),
      prompt: 'consent',
      include_granted_scopes: true,
      state
    });
  }

  static consumeState(state?: string): string | null {
    if (!state) return null;
    const entry = pendingStates.get(state);
    pendingStates.delete(state);
    if (!entry || entry.expires < Date.now()) return null;
    return entry.userId;
  }

  /** Exchanges authorization code for tokens and stores them encrypted. */
  static async handleCallback(code: string, userId: string) {
    const oauth2Client = this.getClient();
    try {
      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      let email: string | undefined;
      try {
        const info = await google.oauth2({ version: 'v2', auth: oauth2Client }).userinfo.get();
        email = info.data.email || undefined;
      } catch { /* email is optional */ }

      const existing = store.getIntegration(userId, 'google_workspace');
      // Google only returns a refresh_token on first consent; keep the old one if absent
      const prev = existing ? TokenVault.get(existing.token_ref) : null;
      const merged = { ...tokens, refresh_token: tokens.refresh_token || prev?.refresh_token };
      const tokenRef = `tok_google_${userId}`;
      TokenVault.put(tokenRef, merged);

      store.saveIntegration({
        id: existing?.id || `int_google_${Date.now()}`,
        user_id: userId,
        provider: 'google_workspace',
        scopes: getGoogleScopes(),
        token_ref: tokenRef,
        status: 'CONNECTED',
        account_email: email,
        connected_at: new Date().toISOString(),
        expires_at: tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : undefined
      });
      return { success: true };
    } catch (err: any) {
      if (isProd()) {
        console.error('Google OAuth code exchange failed:', err.message);
        return { success: false, error: err.message };
      }
      console.warn('Google OAuth failed, using sandbox connection (non-production only):', err.message);
      store.saveIntegration({
        id: `int_google_${Date.now()}`,
        user_id: userId,
        provider: 'google_workspace',
        scopes: getGoogleScopes(),
        token_ref: 'sandbox',
        status: 'CONNECTED',
        account_email: 'alex.founder@company.com',
        connected_at: new Date().toISOString()
      });
      return { success: true, sandbox: true };
    }
  }

  /**
   * Returns an authorized client for a user, or null if the user has no real Google tokens
   * (callers then fall back to sandbox data when not in production).
   */
  static getAuthorizedClient(userId: string) {
    if (!hasRealCreds()) return null;
    const integration = store.getIntegration(userId, 'google_workspace');
    if (!integration || integration.status !== 'CONNECTED' || integration.token_ref === 'sandbox') return null;
    const tokens = TokenVault.get(integration.token_ref);
    if (!tokens) return null;

    const client = this.getClient();
    client.setCredentials(tokens);
    // Persist refreshed access tokens
    client.on('tokens', (fresh) => {
      TokenVault.put(integration.token_ref, { ...tokens, ...fresh, refresh_token: fresh.refresh_token || tokens.refresh_token });
    });
    return client;
  }

  /** Revokes at Google, deletes stored tokens, marks disconnected. */
  static async disconnect(userId: string) {
    const integration = store.getIntegration(userId, 'google_workspace');
    if (!integration) return;
    const tokens = TokenVault.get(integration.token_ref);
    const token = tokens?.refresh_token || tokens?.access_token;
    if (token) {
      try { await this.getClient().revokeToken(token); } catch { /* already revoked */ }
    }
    TokenVault.delete(integration.token_ref);
    store.disconnectIntegration(integration.id);
  }
}
