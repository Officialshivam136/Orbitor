// Browser stand-in for Node's `process` (the server code reads env vars, cwd, uptime…).
// Everything runs in SANDBOX_SIMULATOR mode with dummy keys, so no real external call is ever made.
import { Buffer } from 'buffer';
const g = globalThis as any;
g.Buffer = g.Buffer || Buffer;
const started = Date.now();
g.process = {
  ...(g.process || {}),
  env: {
    ORBIT_MODE: 'SANDBOX_SIMULATOR',
    GEMINI_API_KEY: 'dummy_gemini_key_for_prototype',
    WHATSAPP_PHONE_NUMBER_ID: '000000000000000',
    WHATSAPP_ACCESS_TOKEN: 'dummy_whatsapp_access_token',
    WHATSAPP_VERIFY_TOKEN: 'orbit_pilot_verify_token_2026',
    GOOGLE_CLIENT_ID: 'dummy-client-id.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'dummy_google_client_secret',
    USER_TIMEZONE: 'Asia/Kolkata',
    NODE_ENV: 'production'
  },
  cwd: () => '/',
  uptime: () => (Date.now() - started) / 1000,
  memoryUsage: () => ({ rss: 48e6, heapUsed: 24e6, heapTotal: 36e6 }),
  version: 'v20-browser',
  platform: 'browser'
};
export {};
