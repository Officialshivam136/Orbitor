// Tiny in-memory filesystem so the server's JSON store works inside the browser tab.
const files = new Map<string, string>();
const dirs = new Set<string>();
const fs = {
  existsSync: (p: string) => files.has(p) || dirs.has(p),
  mkdirSync: (p: string) => { dirs.add(p); },
  readFileSync: (p: string) => { if (!files.has(p)) throw new Error('ENOENT ' + p); return files.get(p)!; },
  writeFileSync: (p: string, d: any) => { files.set(p, String(d)); },
  renameSync: (a: string, b: string) => { files.set(b, files.get(a) ?? ''); files.delete(a); },
  statSync: (p: string) => ({ size: (files.get(p) || '').length }),
  unlinkSync: (p: string) => { files.delete(p); }
};
export default fs;
export const { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, statSync, unlinkSync } = fs;
