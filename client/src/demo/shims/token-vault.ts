// Browser demo: tokens live in memory only (the real vault encrypts them on disk).
const mem = new Map<string, any>();
export class TokenVault {
  static put(ref: string, v: any) { mem.set(ref, v); }
  static get(ref: string) { return mem.get(ref) ?? null; }
  static delete(ref: string) { mem.delete(ref); }
}
