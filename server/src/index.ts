// Project Orbit — Server Entry Point
// Implements PRD Section 7, 8, 9, 10, 11

// Must be first: ES imports are hoisted, so .env has to load before any module reads process.env
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initializeDatabase } from './db/seed.js';
import { ReminderScheduler } from './jobs/reminder-scheduler.js';
import { apiRouter } from './routes/api.routes.js';
import { webhookRouter } from './routes/webhook.routes.js';
import { testSuiteRouter } from './routes/test-suite.routes.js';
import { standardApiLimiter, webhookIngestLimiter } from './middleware/rate-limiter.js';
import { store } from './db/store.js';

// Register all PRD tools
import './tools/gmail.js';
import './tools/calendar.js';
import './tools/research.js';
import './tools/reminders.js';
import './tools/memory.js';
import './tools/document.js';
import './tools/ticketing.js';
import './tools/quick-commerce.js';
import './tools/travel.js';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;

// Tunnel guard: requests that arrive through a public tunnel (Cloudflare / ngrok / any proxy)
// carry forwarding headers. The /api surface has no login, so only the signed WhatsApp
// webhook may be reached that way. Local requests (web console, adb, curl) are unaffected.
app.use((req, res, next) => {
  const viaTunnel = !!(
    req.headers['cf-connecting-ip'] ||
    req.headers['cf-ray'] ||
    req.headers['x-forwarded-for'] ||
    req.headers['ngrok-trace-id']
  );
  if (viaTunnel && !(req.path === '/api/webhook/whatsapp')) {
    return res.status(404).send('Not found');
  }
  next();
});

// Middlewares
app.use(cors({ origin: true, credentials: true }));
// Keep the raw body: Meta signs the exact bytes, not re-serialized JSON
app.use(express.json({
  limit: '10mb',
  verify: (req: any, _res, buf) => { req.rawBody = buf; }
}));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const mem = process.memoryUsage();
  res.json({
    status: 'HEALTHY',
    product: 'Project Orbit',
    version: '2.0.0-production',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: store.getDbStats(),
    memory: {
      rssMb: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024))
    },
    integrations: {
      hasGeminiApiKey: !!process.env.GEMINI_API_KEY,
      hasWhatsappToken: !!process.env.WHATSAPP_ACCESS_TOKEN,
      hasGoogleOAuth: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
    }
  });
});

// Mount Routes with Production Rate Limiting
app.use('/api/webhook', webhookIngestLimiter, webhookRouter);
app.use('/api/test-suite', testSuiteRouter);
app.use('/api', standardApiLimiter, apiRouter);

// Serve Web Console frontend if built
import path from 'path';
import fs from 'fs';
const clientDist = path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(clientDist, 'index.html'));
    }
  });
}

// Initialize DB and Seed Data
initializeDatabase();

// Start Background Reminder Worker
ReminderScheduler.start(10000);

// Start HTTP Server
const server = app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Project Orbit API Server running on port ${PORT}`);
  console.log(`📡 Webhook Endpoint: http://localhost:${PORT}/api/webhook/whatsapp`);
  console.log(`🧪 Test Suite Endpoint: http://localhost:${PORT}/api/test-suite/run`);
  console.log(`====================================================`);
});

process.on('SIGTERM', () => {
  ReminderScheduler.stop();
  server.close();
});
