// Only used in PRODUCTION_CLOUD mode; the browser demo is sandbox-only.
class OAuth2 {
  generateAuthUrl(o: any) { return 'https://accounts.google.com/o/oauth2/v2/auth?demo=1&state=' + (o?.state || ''); }
  setCredentials() {} async getToken() { return { tokens: {} }; } async refreshAccessToken() { return { credentials: {} }; }
}
const stub = () => ({ events: {}, userinfo: { get: async () => ({ data: {} }) } });
export const google: any = { auth: { OAuth2 }, calendar: stub, oauth2: stub };
