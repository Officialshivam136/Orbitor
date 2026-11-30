// Project Orbit — Encrypted OAuth token vault (AES-256-GCM, file-backed)
// Tokens are kept OUT of orbit_db.json; the Integration record holds only a reference.

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VAULT_PATH = path.join(__dirname, '../../data/token_vault.enc.json');

function getKey(): Buffer {
  const secret = process.env.TOKEN_ENCRYPTION_KEY;
  if (!secret) {
    if (process.env.ORBIT_MODE === 'PRODUCTION_CLOUD') {
      throw new Error('TOKEN_ENCRYPTION_KEY is required in PRODUCTION_CLOUD mode');
    }
    return crypto.createHash('sha256').update('orbit-dev-only-key').digest();
  }
  return crypto.createHash('sha256').update(secret).digest();
}

function readAll(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(VAULT_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, string>) {
  fs.mkdirSync(path.dirname(VAULT_PATH), { recursive: true });
  fs.writeFileSync(VAULT_PATH, JSON.stringify(data), { mode: 0o600 });
}

export class TokenVault {
  static put(ref: string, value: object) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
    const enc = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
    const blob = Buffer.concat([iv, cipher.getAuthTag(), enc]).toString('base64');
    const all = readAll();
    all[ref] = blob;
    writeAll(all);
  }

  static get<T = any>(ref: string): T | null {
    const blob = readAll()[ref];
    if (!blob) return null;
    try {
      const buf = Buffer.from(blob, 'base64');
      const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), buf.subarray(0, 12));
      decipher.setAuthTag(buf.subarray(12, 28));
      const dec = Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]);
      return JSON.parse(dec.toString('utf8'));
    } catch {
      return null;
    }
  }

  static delete(ref: string) {
    const all = readAll();
    if (ref in all) {
      delete all[ref];
      writeAll(all);
    }
  }
}
