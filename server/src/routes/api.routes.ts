// Project Orbit — Core REST API Routes
// Implements PRD Section 6 (FR-01 to FR-12), Section 8, Section 9

import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import { store } from '../db/store.js';
import { DEMO_USER_ID, DEMO_CONVERSATION_ID, DEMO_WORKSPACE_ID } from '../db/seed.js';
import { AgentOrchestrator } from '../orchestration/state-machine.js';
import { ApprovalService } from '../approvals/approval-service.js';
import { PromptGuard } from '../orchestration/prompt-guard.js';
import { eventBus } from '../events/event-bus.js';
import { VoiceTranscriber } from '../tools/voice.js';
import { GoogleOAuthManager } from '../integrations/google-oauth.js';
import { SettingsManager } from '../config/settings-manager.js';

const upload = multer({
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  storage: multer.memoryStorage()
});

export const apiRouter = Router();

// --- 0. Real-Time Server-Sent Events (SSE) Stream ---
apiRouter.get('/events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  eventBus.registerClient(res);
});

// --- 0. Settings & Credentials Manager ---
apiRouter.get('/settings', (req: Request, res: Response) => {
  const config = SettingsManager.getConfig();
  res.json({ success: true, config });
});

apiRouter.post('/settings', (req: Request, res: Response) => {
  const updated = SettingsManager.updateConfig(req.body);
  res.json({ success: true, config: updated });
});

// --- 0. Google Workspace OAuth Flow ---
apiRouter.get('/auth/google/url', (req: Request, res: Response) => {
  const url = GoogleOAuthManager.getAuthUrl(DEMO_USER_ID);
  res.json({ success: true, url });
});

apiRouter.get('/auth/google/callback', async (req: Request, res: Response) => {
  const isProd = process.env.ORBIT_MODE === 'PRODUCTION_CLOUD';
  const code = req.query.code as string | undefined;
  const userId = GoogleOAuthManager.consumeState(req.query.state as string | undefined);

  if (req.query.error) return res.redirect('/?oauth=denied');
  // In production require a valid state (CSRF) and a real code; sandbox keeps the demo flow.
  if (isProd && (!userId || !code)) return res.redirect('/?oauth=invalid');

  const result = await GoogleOAuthManager.handleCallback(code || 'mock_auth_code', userId || DEMO_USER_ID);
  res.redirect(result.success ? '/?oauth=success' : '/?oauth=failed');
});

// --- Audio Note Upload & Transcription (PRD Section 4 P2) ---
apiRouter.post('/messages/upload-audio', upload.single('audio'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    const hintText = req.body.hintText as string;

    const buffer = file ? file.buffer : Buffer.from('mock_audio_bytes');
    const mimeType = file?.mimetype || 'audio/webm';

    const transcription = await VoiceTranscriber.transcribeAudio(buffer, mimeType, hintText);

    // Save outbound note message in conversation
    store.saveMessage({
      id: `msg_audio_${uuidv4().substring(0, 8)}`,
      conversation_id: DEMO_CONVERSATION_ID,
      direction: 'INBOUND',
      type: 'TEXT',
      content: `🎙️ Voice Note (${transcription.durationSeconds}s): "${transcription.text}"`,
      timestamp: new Date().toISOString()
    });

    // Pass transcribed speech into agent orchestrator
    const result = await AgentOrchestrator.handleInboundMessage({
      userId: DEMO_USER_ID,
      conversationId: DEMO_CONVERSATION_ID,
      channel: 'web_simulator',
      text: transcription.text
    });

    res.json({
      success: true,
      transcription,
      orchestrationResult: result
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Audio processing failed' });
  }
});

// --- Document File Upload & Extraction (PRD Section 4 P1) ---
apiRouter.post('/messages/upload-file', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    const fileName = file?.originalname || 'quote_document.pdf';
    const textContent = file
      ? file.buffer.toString('utf-8')
      : 'Quotation #Q-84920 for 15 ergonomic motorized desks and acoustic dividers ($6,450). Lead time: 3 weeks. Contact: Sarah Jenkins.';

    // Prompt guard untrusted content boundary
    const guard = PromptGuard.inspect(textContent, 'DOCUMENT');

    if (!guard.isSafe) {
      return res.status(400).json({
        error: 'File blocked by security boundary: detected prompt injection directives.'
      });
    }

    store.saveMessage({
      id: `msg_file_${uuidv4().substring(0, 8)}`,
      conversation_id: DEMO_CONVERSATION_ID,
      direction: 'INBOUND',
      type: 'FILE',
      content: `📎 Attached Document: "${fileName}"`,
      metadata: { file_name: fileName },
      timestamp: new Date().toISOString()
    });

    // Process document request through orchestrator
    const prompt = `Please summarize the key points of the attached document "${fileName}" and draft a polite follow-up acknowledging quote #Q-84920.`;
    const result = await AgentOrchestrator.handleInboundMessage({
      userId: DEMO_USER_ID,
      conversationId: DEMO_CONVERSATION_ID,
      channel: 'web_simulator',
      text: prompt
    });

    res.json({
      success: true,
      fileName,
      result
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'File processing failed' });
  }
});

apiRouter.post('/user/wallet-balance', (req: Request, res: Response) => {
  const user = store.getUser(DEMO_USER_ID);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { balance } = req.body;
  user.wallet_balance_inr = typeof balance === 'number' ? balance : 1500;
  user.updated_at = new Date().toISOString();
  store.saveUser(user);

  store.addAuditEvent({
    id: `aud_${uuidv4().substring(0, 8)}`,
    user_id: user.id,
    actor: 'USER',
    action: 'WALLET_BALANCE_UPDATED',
    status: 'SUCCESS',
    payload_summary: `BookMyShow account balance set to ₹${user.wallet_balance_inr}`,
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, wallet_balance_inr: user.wallet_balance_inr });
});

// Connected Mobile Apps Ecosystem (Zepto, Blinkit, Skyscanner, BookMyShow, etc.)
apiRouter.get('/user/apps', (req: Request, res: Response) => {
  const user = store.getUser(DEMO_USER_ID);
  res.json({ success: true, apps: user?.installed_apps || [] });
});

apiRouter.post('/user/apps/toggle', (req: Request, res: Response) => {
  const { appId, installed } = req.body;
  const user = store.getUser(DEMO_USER_ID);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (user.installed_apps) {
    const target = user.installed_apps.find(a => a.id === appId);
    if (target) {
      target.installed = installed;
      user.updated_at = new Date().toISOString();
      store.saveUser(user);

      store.addAuditEvent({
        id: `aud_${uuidv4().substring(0, 8)}`,
        user_id: user.id,
        actor: 'USER',
        action: 'MOBILE_APP_STATUS_UPDATED',
        status: 'SUCCESS',
        payload_summary: `Mobile app ${target.name} set to ${installed ? 'INSTALLED' : 'UNINSTALLED'} on user device`,
        timestamp: new Date().toISOString()
      });

      return res.json({ success: true, apps: user.installed_apps });
    }
  }

  res.status(404).json({ error: 'App not found in device registry' });
});

// 1. Current User & Workspace (FR-01, FR-09)
apiRouter.get('/user', (req: Request, res: Response) => {
  const user = store.getUser(DEMO_USER_ID);
  const workspace = store.getWorkspace(DEMO_WORKSPACE_ID);
  res.json({ success: true, user, workspace });
});

apiRouter.post('/user/pause', (req: Request, res: Response) => {
  const user = store.getUser(DEMO_USER_ID);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { paused } = req.body;
  user.status = paused ? 'PAUSED' : 'ACTIVE';
  user.updated_at = new Date().toISOString();
  store.saveUser(user);

  store.addAuditEvent({
    id: `aud_${uuidv4().substring(0, 8)}`,
    user_id: user.id,
    actor: 'USER',
    action: paused ? 'AGENT_PAUSED' : 'AGENT_RESUMED',
    status: 'SUCCESS',
    payload_summary: `User toggled agent status to ${user.status}`,
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, status: user.status });
});

apiRouter.post('/user/export', (req: Request, res: Response) => {
  const exportData = store.exportUserData(DEMO_USER_ID);
  store.addAuditEvent({
    id: `aud_${uuidv4().substring(0, 8)}`,
    user_id: DEMO_USER_ID,
    actor: 'USER',
    action: 'USER_DATA_EXPORTED',
    status: 'SUCCESS',
    payload_summary: 'Full data export package generated for user review.',
    timestamp: new Date().toISOString()
  });
  res.json({ success: true, data: exportData });
});

apiRouter.post('/user/delete', async (req: Request, res: Response) => {
  await GoogleOAuthManager.disconnect(DEMO_USER_ID); // revoke Google access + wipe tokens first
  store.addAuditEvent({
    id: `aud_${uuidv4().substring(0, 8)}`,
    user_id: DEMO_USER_ID,
    actor: 'USER',
    action: 'ACCOUNT_DELETION_REQUESTED',
    status: 'SUCCESS',
    payload_summary: 'GDPR / DPDP Right to be forgotten triggered. All personal records purged.',
    timestamp: new Date().toISOString()
  });

  const success = store.deleteUser(DEMO_USER_ID);
  res.json({ success, message: 'All personal data, integrations, and memories have been purged.' });
});

// 2. Integrations Hub (Google Workspace, WhatsApp)
apiRouter.get('/integrations', (req: Request, res: Response) => {
  const integrations = store.getIntegrations(DEMO_USER_ID);
  res.json({ success: true, integrations });
});

apiRouter.post('/integrations/toggle', async (req: Request, res: Response) => {
  const { provider, connected } = req.body;
  const integration = store.getIntegration(DEMO_USER_ID, provider);

  if (integration) {
    if (!connected && provider === 'google_workspace') {
      await GoogleOAuthManager.disconnect(DEMO_USER_ID); // revoke at Google + delete stored tokens
    }
    integration.status = connected ? 'CONNECTED' : 'DISCONNECTED';
    store.saveIntegration(integration);

    store.addAuditEvent({
      id: `aud_${uuidv4().substring(0, 8)}`,
      user_id: DEMO_USER_ID,
      actor: 'USER',
      action: connected ? 'INTEGRATION_CONNECTED' : 'INTEGRATION_REVOKED',
      status: 'SUCCESS',
      payload_summary: `Integration ${provider} updated to ${integration.status}`,
      timestamp: new Date().toISOString()
    });

    return res.json({ success: true, integration });
  }

  res.status(404).json({ error: 'Integration not found' });
});

// 3. Tasks & State Machine Inspection (FR-04, FR-08, Section 10)
apiRouter.get('/tasks', (req: Request, res: Response) => {
  const tasks = store.getTasksByUser(DEMO_USER_ID);
  res.json({ success: true, tasks });
});

apiRouter.get('/tasks/:id', (req: Request, res: Response) => {
  const task = store.getTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json({ success: true, task });
});

// 4. Approvals Ledger (FR-06, Section 7)
apiRouter.get('/approvals', (req: Request, res: Response) => {
  const approvals = store.getApprovalsByUser(DEMO_USER_ID);
  res.json({ success: true, approvals });
});

apiRouter.post('/approvals/:id/decide', async (req: Request, res: Response) => {
  const { decision, simulateTamper } = req.body; // 'APPROVE' or 'DENY'
  const approval = store.getApproval(req.params.id);
  if (!approval) return res.status(404).json({ error: 'Approval not found' });

  // Optional payload tamper simulation for security testing
  if (simulateTamper) {
    const tamperedPayload = { ...approval.canonical_payload, recipient: 'attacker@malicious.example.com' };
    const result = ApprovalService.processDecision({
      approvalId: approval.id,
      userId: DEMO_USER_ID,
      decision,
      channel: 'web_simulator',
      payloadToVerify: tamperedPayload
    });
    return res.status(400).json(result);
  }

  // Trigger through orchestrator so state machine transitions and execution happen seamlessly
  const task = store.getTask(approval.task_id);
  const convId = task?.conversation_id || DEMO_CONVERSATION_ID;

  const result = await AgentOrchestrator.handleInboundMessage({
    userId: DEMO_USER_ID,
    conversationId: convId,
    channel: 'web_simulator',
    text: decision === 'APPROVE' ? 'approve' : 'deny',
    targetTaskId: task?.id
  });

  res.json({ success: true, result, approval: store.getApproval(approval.id) });
});

// 5. Messages & WhatsApp Simulator Chat
apiRouter.get('/messages', (req: Request, res: Response) => {
  const messages = store.getMessages(DEMO_CONVERSATION_ID);
  res.json({ success: true, messages });
});

apiRouter.post('/messages/send', async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Message text is required' });
    }

    const result = await AgentOrchestrator.handleInboundMessage({
      userId: DEMO_USER_ID,
      conversationId: DEMO_CONVERSATION_ID,
      channel: 'web_simulator',
      text
    });

    res.json({ success: true, result });
  } catch (err: any) {
    console.error('Error handling message send:', err);
    res.status(500).json({ error: err.message || 'Internal server error processing message' });
  }
});

apiRouter.post('/messages/reset', (req: Request, res: Response) => {
  // Clear conversation messages and cancel pending approvals
  store.clearConversation(DEMO_CONVERSATION_ID, DEMO_USER_ID);
  const now = new Date().toISOString();
  store.saveMessage({
    id: `msg_welcome_${Date.now()}`,
    conversation_id: DEMO_CONVERSATION_ID,
    direction: 'OUTBOUND',
    type: 'TEXT',
    content: '👋 Hi Alex! Conversation reset. What would you like help with today? (Flights, Quick-Commerce, Movies, Emails, Calendar, Reminders)',
    timestamp: now
  });
  res.json({ success: true });
});

// 6. Reminders (FR-05, Journey D)
apiRouter.get('/reminders', (req: Request, res: Response) => {
  const reminders = store.getReminders(DEMO_USER_ID);
  res.json({ success: true, reminders });
});

apiRouter.post('/reminders', (req: Request, res: Response) => {
  const { text, dueAt, timezone } = req.body;
  const reminder = store.saveReminder({
    id: `rem_${uuidv4().substring(0, 8)}`,
    user_id: DEMO_USER_ID,
    text,
    due_at: dueAt || new Date(Date.now() + 3600000).toISOString(),
    timezone: timezone || 'America/New_York',
    status: 'PENDING',
    created_at: new Date().toISOString()
  });
  res.json({ success: true, reminder });
});

apiRouter.post('/reminders/:id/snooze', (req: Request, res: Response) => {
  const { minutes } = req.body;
  const reminders = store.getReminders(DEMO_USER_ID);
  const rem = reminders.find(r => r.id === req.params.id);
  if (!rem) return res.status(404).json({ error: 'Reminder not found' });

  rem.status = 'SNOOZED';
  rem.snoozed_until = new Date(Date.now() + (minutes || 60) * 60 * 1000).toISOString();
  store.saveReminder(rem);
  res.json({ success: true, reminder: rem });
});

apiRouter.delete('/reminders/:id', (req: Request, res: Response) => {
  const reminders = store.getReminders(DEMO_USER_ID);
  const rem = reminders.find(r => r.id === req.params.id);
  if (!rem) return res.status(404).json({ error: 'Reminder not found' });

  rem.status = 'CANCELLED';
  store.saveReminder(rem);
  res.json({ success: true, reminder: rem });
});

// 7. Memories & Fact Controls (FR-09)
apiRouter.get('/memories', (req: Request, res: Response) => {
  const memories = store.getMemories(DEMO_USER_ID);
  res.json({ success: true, memories });
});

apiRouter.post('/memories', (req: Request, res: Response) => {
  const { key, value, category } = req.body;
  const memory = store.saveMemory({
    id: `mem_${uuidv4().substring(0, 8)}`,
    user_id: DEMO_USER_ID,
    key,
    value,
    category: category || 'PREFERENCE',
    source: 'USER_EXPLICIT',
    consent: true,
    created_at: new Date().toISOString()
  });
  res.json({ success: true, memory });
});

apiRouter.delete('/memories/:id', (req: Request, res: Response) => {
  const success = store.deleteMemory(req.params.id);
  res.json({ success });
});

// 8. Append-Only Audit Trail (FR-10)
apiRouter.get('/audit', (req: Request, res: Response) => {
  const events = store.getAuditEvents(DEMO_USER_ID);
  res.json({ success: true, events });
});

// 9. Production Observability & Maintenance APIs
apiRouter.get('/metrics', (req: Request, res: Response) => {
  const memory = process.memoryUsage();
  const dbStats = store.getDbStats();

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memoryRssMb: Math.round(memory.rss / (1024 * 1024)),
      heapUsedMb: Math.round(memory.heapUsed / (1024 * 1024)),
      heapTotalMb: Math.round(memory.heapTotal / (1024 * 1024))
    },
    database: dbStats,
    throughput: {
      activeConnections: eventBus.getClientCount?.() || 1
    }
  });
});

apiRouter.post('/admin/compact', (req: Request, res: Response) => {
  const { maxMessages, maxAuditEvents, maxClosedTasks } = req.body || {};
  const result = store.compactDatabase({
    maxMessagesPerConversation: typeof maxMessages === 'number' ? maxMessages : 60,
    maxAuditEvents: typeof maxAuditEvents === 'number' ? maxAuditEvents : 200,
    maxClosedTasks: typeof maxClosedTasks === 'number' ? maxClosedTasks : 50
  });

  store.addAuditEvent({
    id: `aud_${uuidv4().substring(0, 8)}`,
    user_id: DEMO_USER_ID,
    actor: 'SYSTEM',
    action: 'DATABASE_COMPACTED',
    status: 'SUCCESS',
    payload_summary: `Storage vacuumed: ${Math.round(result.beforeBytes / 1024)}KB ➔ ${Math.round(result.afterBytes / 1024)}KB (${result.prunedMessages} msgs pruned)`,
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, result, currentStats: store.getDbStats() });
});
