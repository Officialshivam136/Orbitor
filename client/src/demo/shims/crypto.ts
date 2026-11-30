import { sha256 } from '@noble/hashes/sha2.js';
import { hmac } from '@noble/hashes/hmac.js';
import { Buffer } from 'buffer';

const toBytes = (d: any): Uint8Array => (typeof d === 'string' ? new TextEncoder().encode(d) : new Uint8Array(d));
const hasher = (fn: (b: Uint8Array) => Uint8Array) => {
  const chunks: Uint8Array[] = [];
  const api: any = {
    update(d: any) { chunks.push(toBytes(d)); return api; },
    digest(enc?: string) {
      const all = Buffer.concat(chunks.map(c => Buffer.from(c)));
      const out = Buffer.from(fn(new Uint8Array(all)));
      return enc ? out.toString(enc as any) : out;
    }
  };
  return api;
};

const crypto = {
  createHash: (_alg: string) => hasher(sha256),
  createHmac: (_alg: string, key: any) => hasher(b => hmac(sha256, toBytes(key), b)),
  randomBytes: (n: number) => Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(n))),
  randomUUID: () => globalThis.crypto.randomUUID(),
  timingSafeEqual: (a: any, b: any) => a.length === b.length && a.every((v: number, i: number) => v === b[i])
};
export default crypto;
export const { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } = crypto;
