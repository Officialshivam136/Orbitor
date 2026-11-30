# Deployment: Keys & Environment Variables

Set these as secrets on the host (never commit `.env`). Required when `ORBIT_MODE=PRODUCTION_CLOUD`.

| Variable | Required | Where to get it | Notes |
|---|---|---|---|
| `ORBIT_MODE` | yes | set to `PRODUCTION_CLOUD` | `SANDBOX_SIMULATOR` = fake providers |
| `NODE_ENV` | yes | `production` | |
| `PORT` | no | host-assigned | default 3001 |
| `WHATSAPP_PHONE_NUMBER_ID` | yes | Meta Developers > WhatsApp > API Setup | |
| `WHATSAPP_ACCESS_TOKEN` | yes | Meta Business > System User permanent token | temporary tokens expire in 24h |
| `WHATSAPP_VERIFY_TOKEN` | yes | you choose a long random string | **change the default in .env.example** |
| `WHATSAPP_APP_SECRET` | yes | Meta app > Settings > Basic | verifies webhook signatures; **change the default** |
| `OWNER_WHATSAPP_NUMBER` | yes | your number, digits only (e.g. 919876543210) | server ignores all other senders if unset |
| `GEMINI_API_KEY` | yes (voice/NLU) | aistudio.google.com/app/apikey | use a paid-tier key in production |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | yes (Calendar/Gmail) | Google Cloud Console > Credentials > OAuth client (Web) | |
| `TOKEN_ENCRYPTION_KEY` | yes | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` | encrypts stored Google tokens; server refuses to start OAuth without it in production |
| `USER_TIMEZONE` | no | IANA name, default `Asia/Kolkata` | used for "today" and free windows |
| `GOOGLE_ENABLE_GMAIL` | no | `false` by default | Gmail is a restricted scope; keep off until Google approves |
| `GOOGLE_REDIRECT_URI` | yes | `https://<your-domain>/api/auth/google/callback` | must match the console exactly; HTTPS only |

## Accounts / approvals needed
1. **Meta Business verification + WhatsApp Business number**, with webhook URL `https://<domain>/api/webhook/whatsapp`.
2. **Google Cloud project**: enable Calendar API and Gmail API; configure the OAuth consent screen with your privacy policy + terms URLs and a verified domain.
   - `gmail.readonly` and `gmail.send` are **restricted scopes**: Google requires OAuth verification and an annual third-party security assessment (CASA) before public use. `calendar.*` are sensitive scopes (verification, no CASA). Consider dropping Gmail scopes for v1.
3. **Public HTTPS domain** hosting the server and the policy pages (Play Store requires a public privacy policy URL).
4. **Persistent database**: data currently lives in `server/data/orbit_db.json`. Use a managed DB with encryption at rest and backups before handling real users.
5. **Google Play** (only if shipping an Android app): the repo has no Android wrapper yet (web client + WhatsApp). You need a Capacitor/TWA wrapper, a Play developer account ($25 one-time), the Data safety form, and a data-deletion path.

## Known gaps before real users
- Calendar is now real (when Google is connected); the Gmail tools are still mocks.
- The app is still single-user (`DEMO_USER_ID`). Serving multiple customers needs per-phone-number user accounts.
- Data is a JSON file; move to a managed DB.
- Data export/delete endpoints exist (`/api/user/export`, `/api/user/delete`) and now revoke Google access.
