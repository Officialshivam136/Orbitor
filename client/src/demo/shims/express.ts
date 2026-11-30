// Minimal Express Router replacement: records routes so the demo dispatcher can call the REAL handlers.
export type Handler = (req: any, res: any, next?: (e?: any) => void) => any;
export interface Route { method: string; pattern: RegExp; keys: string[]; handlers: Handler[]; }

export function Router() {
  const routes: Route[] = [];
  const add = (method: string) => (path: string, ...handlers: Handler[]) => {
    const keys: string[] = [];
    const src = path.replace(/\/:([A-Za-z0-9_]+)/g, (_m, k) => { keys.push(k); return '/([^/]+)'; });
    routes.push({ method, pattern: new RegExp('^' + src + '/?$'), keys, handlers });
  };
  return { routes, get: add('GET'), post: add('POST'), put: add('PUT'), delete: add('DELETE'), patch: add('PATCH'), use: () => {} };
}
export const Request = undefined, Response = undefined, NextFunction = undefined;
export default { Router };
