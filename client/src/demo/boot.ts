// Browser-only demo backend for GitHub Pages.
// Runs the REAL Orbit server logic (state machine, tools, approvals, store) inside the tab and
// answers the console's /api/* calls locally. Sandbox mode + dummy keys: nothing leaves the browser.
import './shims/process';
import { initializeDatabase } from '../../../server/src/db/seed';
import { ReminderScheduler } from '../../../server/src/jobs/reminder-scheduler';
import { apiRouter } from '../../../server/src/routes/api.routes';
import { testSuiteRouter } from '../../../server/src/routes/test-suite.routes';
import { store } from '../../../server/src/db/store';
import { eventBus } from '../../../server/src/events/event-bus';
import '../../../server/src/tools/gmail';
import '../../../server/src/tools/calendar';
import '../../../server/src/tools/research';
import '../../../server/src/tools/reminders';
import '../../../server/src/tools/memory';
import '../../../server/src/tools/document';
import '../../../server/src/tools/ticketing';
import '../../../server/src/tools/quick-commerce';
import '../../../server/src/tools/travel';

initializeDatabase();
ReminderScheduler.start(10000);

const mounts: Array<{ prefix: string; router: any }> = [
  { prefix: '/api/test-suite', router: testSuiteRouter },
  { prefix: '/api', router: apiRouter }
];

function findRoute(method: string, path: string) {
  for (const { prefix, router } of mounts) {
    if (!path.startsWith(prefix)) continue;
    const sub = path.slice(prefix.length) || '/';
    for (const r of router.routes) {
      if (r.method !== method) continue;
      const m = r.pattern.exec(sub);
      if (m) {
        const params: Record<string, string> = {};
        r.keys.forEach((k: string, i: number) => (params[k] = decodeURIComponent(m[i + 1])));
        return { route: r, params };
      }
    }
  }
  return null;
}

function json(d: any, status = 200) {
  return new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });
}

async function dispatch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(raw, location.href);
  const method = (init.method || 'GET').toUpperCase();
  const path = url.pathname.replace(/^.*?(\/api\/)/, '/api/');

  if (path === '/api/health') {
    return json({
      status: 'HEALTHY', product: 'Project Orbit', version: '2.0.0-pages-demo', database: store.getDbStats(),
      integrations: { hasGeminiApiKey: true, hasWhatsappToken: true, hasGoogleOAuth: true }
    });
  }
  const hit = findRoute(method, path);
  if (!hit) return json({ success: false, error: 'Not found' }, 404);

  const body: any = {};
  let file: any;
  if (init.body instanceof FormData) {
    for (const [k, v] of init.body.entries()) {
      if (v instanceof File) file = { buffer: Buffer.from(await v.arrayBuffer()), mimetype: v.type, originalname: v.name, size: v.size };
      else body[k] = v;
    }
  } else if (typeof init.body === 'string' && init.body) {
    try { Object.assign(body, JSON.parse(init.body)); } catch { /* ignore */ }
  }

  return new Promise<Response>((resolve) => {
    let status = 200;
    const res: any = {
      status(c: number) { status = c; return res; },
      json(d: any) { resolve(json(d, status)); return res; },
      send(d: any) { resolve(new Response(typeof d === 'string' ? d : JSON.stringify(d), { status })); return res; },
      redirect(u: string) { resolve(json({ success: true, redirect: u })); return res; },
      setHeader() { return res; }, flushHeaders() {}, write() { return true; }, on() { return res; },
      end() { resolve(new Response('', { status })); }
    };
    const req: any = {
      method, path, params: hit.params, query: Object.fromEntries(url.searchParams),
      body, file, headers: {}, rawBody: Buffer.from('')
    };
    const run = async (i: number): Promise<void> => {
      const h = hit.route.handlers[i];
      if (!h) return;
      try { await h(req, res, () => run(i + 1)); }
      catch (e: any) { resolve(json({ success: false, error: String(e?.message || e) }, 500)); }
    };
    run(0);
  });
}

const realFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const sameOrigin = raw.startsWith('/') || raw.startsWith(location.origin) || !/^[a-z]+:\/\//i.test(raw);
  return sameOrigin && /(^|\/)api\//.test(raw) ? dispatch(input, init) : realFetch(input, init);
};

// Server-Sent Events -> straight into the in-tab event bus
class DemoEventSource {
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  private res: any;
  constructor(_url: string) {
    this.res = {
      write: (s: string) => {
        const m = /^data: ([\s\S]*)\n\n$/.exec(s);
        if (m) setTimeout(() => this.onmessage?.({ data: m[1] }), 0);
        return true;
      },
      on() { /* no-op */ }
    };
    eventBus.registerClient(this.res);
  }
  close() { (eventBus as any).clients?.delete(this.res); }
}
(window as any).EventSource = DemoEventSource;
