// Project Orbit — Runtime Configuration & Credentials Manager
// Implements PRD Section 7 (Credential Isolation & Safe Settings)

import fs from 'fs';
import path from 'path';

export interface OrbitConfig {
  geminiApiKeyMasked: string;
  hasGeminiKey: boolean;
  whatsappPhoneNumberId: string;
  whatsappVerifyToken: string;
  hasWhatsappToken: boolean;
  googleClientId: string;
  hasGoogleSecret: boolean;
  mode: 'SANDBOX_SIMULATOR' | 'PRODUCTION_CLOUD';
}

export class SettingsManager {
  private static envPath = path.resolve(process.cwd(), '.env');

  static getConfig(): OrbitConfig {
    const gemini = process.env.GEMINI_API_KEY || '';
    const waToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
    const googleSecret = process.env.GOOGLE_CLIENT_SECRET || '';

    return {
      geminiApiKeyMasked: gemini ? `${gemini.substring(0, 4)}••••${gemini.slice(-4)}` : '',
      hasGeminiKey: !!gemini,
      whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
      whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN || 'orbit_pilot_verify_token_2026',
      hasWhatsappToken: !!waToken,
      googleClientId: process.env.GOOGLE_CLIENT_ID || '',
      hasGoogleSecret: !!googleSecret,
      mode: (process.env.ORBIT_MODE as any) || 'SANDBOX_SIMULATOR'
    };
  }

  static updateConfig(updates: Partial<{
    geminiApiKey: string;
    whatsappPhoneNumberId: string;
    whatsappAccessToken: string;
    whatsappVerifyToken: string;
    whatsappAppSecret: string;
    googleClientId: string;
    googleClientSecret: string;
    mode: 'SANDBOX_SIMULATOR' | 'PRODUCTION_CLOUD';
  }>) {
    if (updates.geminiApiKey !== undefined && updates.geminiApiKey !== '') {
      process.env.GEMINI_API_KEY = updates.geminiApiKey;
    }
    if (updates.whatsappPhoneNumberId !== undefined) {
      process.env.WHATSAPP_PHONE_NUMBER_ID = updates.whatsappPhoneNumberId;
    }
    if (updates.whatsappAccessToken !== undefined && updates.whatsappAccessToken !== '') {
      process.env.WHATSAPP_ACCESS_TOKEN = updates.whatsappAccessToken;
    }
    if (updates.whatsappVerifyToken !== undefined) {
      process.env.WHATSAPP_VERIFY_TOKEN = updates.whatsappVerifyToken;
    }
    if (updates.whatsappAppSecret !== undefined && updates.whatsappAppSecret !== '') {
      process.env.WHATSAPP_APP_SECRET = updates.whatsappAppSecret;
    }
    if (updates.googleClientId !== undefined) {
      process.env.GOOGLE_CLIENT_ID = updates.googleClientId;
    }
    if (updates.googleClientSecret !== undefined && updates.googleClientSecret !== '') {
      process.env.GOOGLE_CLIENT_SECRET = updates.googleClientSecret;
    }
    if (updates.mode !== undefined) {
      process.env.ORBIT_MODE = updates.mode;
    }

    // Persist to .env file
    const lines = [
      `GEMINI_API_KEY=${process.env.GEMINI_API_KEY || ''}`,
      `WHATSAPP_PHONE_NUMBER_ID=${process.env.WHATSAPP_PHONE_NUMBER_ID || ''}`,
      `WHATSAPP_ACCESS_TOKEN=${process.env.WHATSAPP_ACCESS_TOKEN || ''}`,
      `WHATSAPP_VERIFY_TOKEN=${process.env.WHATSAPP_VERIFY_TOKEN || 'orbit_pilot_verify_token_2026'}`,
      `WHATSAPP_APP_SECRET=${process.env.WHATSAPP_APP_SECRET || 'orbit_app_secret_demo'}`,
      `GOOGLE_CLIENT_ID=${process.env.GOOGLE_CLIENT_ID || ''}`,
      `GOOGLE_CLIENT_SECRET=${process.env.GOOGLE_CLIENT_SECRET || ''}`,
      `ORBIT_MODE=${process.env.ORBIT_MODE || 'SANDBOX_SIMULATOR'}`
    ];

    try {
      fs.writeFileSync(this.envPath, lines.join('\n'), 'utf-8');
    } catch (err) {
      console.warn('Could not write .env file:', err);
    }

    return this.getConfig();
  }
}
