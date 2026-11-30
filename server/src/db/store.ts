import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { eventBus } from '../events/event-bus.js';
import {
  User,
  Workspace,
  Integration,
  Conversation,
  Message,
  Task,
  TaskStep,
  Approval,
  MemoryItem,
  AuditEvent,
  Reminder,
  WebhookEventLog
} from '../types/index.js';

interface DatabaseSchema {
  users: Record<string, User>;
  workspaces: Record<string, Workspace>;
  integrations: Record<string, Integration>;
  conversations: Record<string, Conversation>;
  messages: Record<string, Message>;
  tasks: Record<string, Task>;
  approvals: Record<string, Approval>;
  memoryItems: Record<string, MemoryItem>;
  auditEvents: AuditEvent[];
  reminders: Record<string, Reminder>;
  webhookEvents: Record<string, WebhookEventLog>;
}

class Store {
  private data: DatabaseSchema = {
    users: {},
    workspaces: {},
    integrations: {},
    conversations: {},
    messages: {},
    tasks: {},
    approvals: {},
    memoryItems: {},
    auditEvents: [],
    reminders: {},
    webhookEvents: {}
  };

  private filePath: string;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor() {
    const dataDir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.filePath = path.join(dataDir, 'orbit_db.json');
    this.load();
  }

  private load() {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        this.data = JSON.parse(raw);
      } catch (err) {
        console.error('Error loading database file, initializing fresh:', err);
      }
    }
  }

  private save() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => {
      try {
        const tempPath = `${this.filePath}.tmp`;
        fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
        fs.renameSync(tempPath, this.filePath);
      } catch (err) {
        console.error('Failed to persist database:', err);
      }
    }, 50);
  }

  // --- Users & Workspaces ---
  getUser(id: string): User | undefined {
    return this.data.users[id];
  }

  findUserByPhone(phone: string): User | undefined {
    const phoneHash = crypto.createHash('sha256').update(phone).digest('hex');
    return Object.values(this.data.users).find(u => u.phone_hash === phoneHash);
  }

  saveUser(user: User): User {
    this.data.users[user.id] = user;
    this.save();
    return user;
  }

  deleteUser(id: string): boolean {
    if (!this.data.users[id]) return false;
    delete this.data.users[id];
    // Delete associated items for GDPR / DPDP right-to-be-forgotten
    Object.keys(this.data.workspaces).forEach(wid => {
      if (this.data.workspaces[wid].owner_user_id === id) delete this.data.workspaces[wid];
    });
    Object.keys(this.data.integrations).forEach(iid => {
      if (this.data.integrations[iid].user_id === id) delete this.data.integrations[iid];
    });
    Object.keys(this.data.conversations).forEach(cid => {
      if (this.data.conversations[cid].user_id === id) delete this.data.conversations[cid];
    });
    Object.keys(this.data.memoryItems).forEach(mid => {
      if (this.data.memoryItems[mid].user_id === id) delete this.data.memoryItems[mid];
    });
    Object.keys(this.data.reminders).forEach(rid => {
      if (this.data.reminders[rid].user_id === id) delete this.data.reminders[rid];
    });
    this.save();
    return true;
  }

  getWorkspace(id: string): Workspace | undefined {
    return this.data.workspaces[id];
  }

  getWorkspaceByUserId(userId: string): Workspace | undefined {
    return Object.values(this.data.workspaces).find(w => w.owner_user_id === userId);
  }

  saveWorkspace(ws: Workspace): Workspace {
    this.data.workspaces[ws.id] = ws;
    this.save();
    return ws;
  }

  // --- Integrations ---
  getIntegrations(userId: string): Integration[] {
    return Object.values(this.data.integrations).filter(i => i.user_id === userId);
  }

  getIntegration(userId: string, provider: string): Integration | undefined {
    return Object.values(this.data.integrations).find(i => i.user_id === userId && i.provider === provider);
  }

  saveIntegration(integration: Integration): Integration {
    this.data.integrations[integration.id] = integration;
    this.save();
    eventBus.broadcast('INTEGRATION_STATUS_CHANGED', integration);
    return integration;
  }

  disconnectIntegration(id: string): boolean {
    const item = this.data.integrations[id];
    if (item) {
      item.status = 'DISCONNECTED';
      this.save();
      return true;
    }
    return false;
  }

  // --- Conversations & Messages ---
  getConversation(id: string): Conversation | undefined {
    return this.data.conversations[id];
  }

  getConversationByThread(userId: string, threadId: string): Conversation | undefined {
    return Object.values(this.data.conversations).find(
      c => c.user_id === userId && c.external_thread_id === threadId
    );
  }

  /** Newest first, so callers can pick the user's most recently active chat */
  getConversationsByUser(userId: string): Conversation[] {
    return Object.values(this.data.conversations)
      .filter(c => c.user_id === userId)
      .sort((a, b) => new Date(b.last_interaction_at).getTime() - new Date(a.last_interaction_at).getTime());
  }

  saveConversation(conv: Conversation): Conversation {
    this.data.conversations[conv.id] = conv;
    this.save();
    return conv;
  }

  getMessages(conversationId: string): Message[] {
    return Object.values(this.data.messages)
      .filter(m => m.conversation_id === conversationId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  clearConversation(conversationId: string, userId: string = 'usr_orbit_demo_01') {
    // 1. Clear messages in this conversation
    Object.keys(this.data.messages).forEach(mid => {
      if (this.data.messages[mid].conversation_id === conversationId) {
        delete this.data.messages[mid];
      }
    });

    // 2. Cancel any pending approval or input tasks
    Object.values(this.data.tasks).forEach(t => {
      if (t.user_id === userId && (t.status === 'AWAITING_APPROVAL' || t.status === 'NEEDS_INPUT' || t.status === 'RUNNING')) {
        t.status = 'CANCELLED';
      }
    });

    // 3. Mark any pending approvals as CANCELLED
    Object.values(this.data.approvals).forEach(a => {
      if (a.user_id === userId && a.decision === 'PENDING') {
        a.decision = 'CANCELLED';
        a.used = true;
      }
    });

    this.save();
    eventBus.broadcast('CONVERSATION_RESET', { conversationId, userId });
  }

  saveMessage(msg: Message): Message {
    this.data.messages[msg.id] = msg;
    const conv = this.data.conversations[msg.conversation_id];
    if (conv) {
      conv.last_interaction_at = msg.timestamp;
    }
    this.save();
    eventBus.broadcast('MESSAGE_CREATED', msg);
    return msg;
  }

  // --- Tasks & Steps ---
  getTask(id: string): Task | undefined {
    return this.data.tasks[id];
  }

  getTasksByUser(userId: string): Task[] {
    return Object.values(this.data.tasks)
      .filter(t => t.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  saveTask(task: Task): Task {
    this.data.tasks[task.id] = task;
    this.save();
    eventBus.broadcast('TASK_UPDATED', task);
    return task;
  }

  // --- Approvals ---
  getApproval(id: string): Approval | undefined {
    return this.data.approvals[id];
  }

  getPendingApprovalForTask(taskId: string): Approval | undefined {
    return Object.values(this.data.approvals).find(
      a => a.task_id === taskId && a.decision === 'PENDING' && !a.used
    );
  }

  getApprovalsByUser(userId: string): Approval[] {
    return Object.values(this.data.approvals)
      .filter(a => a.user_id === userId)
      .sort((a, b) => new Date(b.expires_at).getTime() - new Date(a.expires_at).getTime());
  }

  saveApproval(approval: Approval): Approval {
    this.data.approvals[approval.id] = approval;
    this.save();
    eventBus.broadcast(approval.used ? 'APPROVAL_DECIDED' : 'APPROVAL_CREATED', approval);
    return approval;
  }

  // --- Memory ---
  getMemories(userId: string): MemoryItem[] {
    return Object.values(this.data.memoryItems).filter(m => m.user_id === userId);
  }

  saveMemory(item: MemoryItem): MemoryItem {
    this.data.memoryItems[item.id] = item;
    this.save();
    return item;
  }

  deleteMemory(id: string): boolean {
    if (this.data.memoryItems[id]) {
      delete this.data.memoryItems[id];
      this.save();
      return true;
    }
    return false;
  }

  // --- Reminders ---
  getReminders(userId: string): Reminder[] {
    return Object.values(this.data.reminders)
      .filter(r => r.user_id === userId)
      .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime());
  }

  getDueReminders(): Reminder[] {
    const now = new Date();
    return Object.values(this.data.reminders).filter(r => {
      if (r.status === 'PENDING') {
        return new Date(r.due_at) <= now;
      }
      if (r.status === 'SNOOZED' && r.snoozed_until) {
        return new Date(r.snoozed_until) <= now;
      }
      return false;
    });
  }

  saveReminder(r: Reminder): Reminder {
    this.data.reminders[r.id] = r;
    this.save();
    eventBus.broadcast('REMINDER_UPDATED', r);
    return r;
  }

  // --- Audit Events ---
  addAuditEvent(event: AuditEvent): AuditEvent {
    this.data.auditEvents.unshift(event);
    // Keep bounded audit log (e.g. latest 2000 events)
    if (this.data.auditEvents.length > 2000) {
      this.data.auditEvents = this.data.auditEvents.slice(0, 2000);
    }
    this.save();
    eventBus.broadcast('AUDIT_LOG_ENTRY', event);
    return event;
  }

  getAuditEvents(userId?: string): AuditEvent[] {
    if (!userId) return this.data.auditEvents;
    return this.data.auditEvents.filter(e => e.user_id === userId);
  }

  compactDatabase(options?: {
    maxMessagesPerConversation?: number;
    maxAuditEvents?: number;
    maxClosedTasks?: number;
  }): {
    beforeBytes: number;
    afterBytes: number;
    prunedMessages: number;
    prunedTasks: number;
    prunedAuditEvents: number;
  } {
    const maxMsgs = options?.maxMessagesPerConversation ?? 60;
    const maxAudit = options?.maxAuditEvents ?? 200;
    const maxClosed = options?.maxClosedTasks ?? 50;

    let beforeBytes = 0;
    try {
      beforeBytes = fs.statSync(this.filePath).size;
    } catch (e) {
      // ignore
    }

    let prunedMessages = 0;
    let prunedTasks = 0;
    let prunedAuditEvents = 0;

    // 1. Group messages by conversation and keep latest N
    const msgsByConv: Record<string, Message[]> = {};
    Object.values(this.data.messages).forEach(m => {
      if (!msgsByConv[m.conversation_id]) msgsByConv[m.conversation_id] = [];
      msgsByConv[m.conversation_id].push(m);
    });

    const newMessages: Record<string, Message> = {};
    Object.entries(msgsByConv).forEach(([convId, list]) => {
      list.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      const kept = list.slice(-maxMsgs);
      prunedMessages += list.length - kept.length;
      kept.forEach(m => { newMessages[m.id] = m; });
    });
    this.data.messages = newMessages;

    // 2. Bound audit events
    if (this.data.auditEvents.length > maxAudit) {
      prunedAuditEvents = this.data.auditEvents.length - maxAudit;
      this.data.auditEvents = this.data.auditEvents.slice(0, maxAudit);
    }

    // 3. Bound old closed/completed/denied tasks
    const activeTasks: Record<string, Task> = {};
    const closedTasks: Task[] = [];
    Object.values(this.data.tasks).forEach(t => {
      if (t.status === 'AWAITING_APPROVAL' || t.status === 'NEEDS_INPUT' || t.status === 'RUNNING' || t.status === 'PLANNED') {
        activeTasks[t.id] = t;
      } else {
        closedTasks.push(t);
      }
    });

    closedTasks.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const keptClosed = closedTasks.slice(0, maxClosed);
    prunedTasks = closedTasks.length - keptClosed.length;
    keptClosed.forEach(t => { activeTasks[t.id] = t; });
    this.data.tasks = activeTasks;

    // Save immediately
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist compacted database:', err);
    }

    let afterBytes = 0;
    try {
      afterBytes = fs.statSync(this.filePath).size;
    } catch (e) {
      // ignore
    }

    return {
      beforeBytes,
      afterBytes,
      prunedMessages,
      prunedTasks,
      prunedAuditEvents
    };
  }

  getDbStats() {
    let sizeBytes = 0;
    try {
      sizeBytes = fs.statSync(this.filePath).size;
    } catch (e) {}

    return {
      usersCount: Object.keys(this.data.users).length,
      tasksCount: Object.keys(this.data.tasks).length,
      activeTasksCount: Object.values(this.data.tasks).filter(t => t.status === 'AWAITING_APPROVAL' || t.status === 'RUNNING' || t.status === 'NEEDS_INPUT').length,
      messagesCount: Object.keys(this.data.messages).length,
      approvalsCount: Object.keys(this.data.approvals).length,
      pendingApprovalsCount: Object.values(this.data.approvals).filter(a => a.decision === 'PENDING').length,
      auditEventsCount: this.data.auditEvents.length,
      remindersCount: Object.keys(this.data.reminders).length,
      memoriesCount: Object.keys(this.data.memoryItems).length,
      sizeBytes,
      sizeKb: Math.round(sizeBytes / 1024)
    };
  }

  // --- Webhook Idempotency ---
  getWebhookEvent(eventId: string): WebhookEventLog | undefined {
    return this.data.webhookEvents[eventId];
  }

  saveWebhookEvent(log: WebhookEventLog): WebhookEventLog {
    this.data.webhookEvents[log.event_id] = log;
    this.save();
    return log;
  }

  // --- Full Export for FR-09 ---
  exportUserData(userId: string): Record<string, any> {
    const user = this.getUser(userId);
    const workspace = this.getWorkspaceByUserId(userId);
    const integrations = this.getIntegrations(userId).map(i => ({
      provider: i.provider,
      scopes: i.scopes,
      status: i.status,
      connected_at: i.connected_at
    })); // Never export raw token_ref
    const memories = this.getMemories(userId);
    const reminders = this.getReminders(userId);
    const tasks = this.getTasksByUser(userId);
    const auditEvents = this.getAuditEvents(userId);

    return {
      exported_at: new Date().toISOString(),
      user: {
        id: user?.id,
        phone_masked: user?.phone_masked,
        timezone: user?.timezone,
        locale: user?.locale,
        status: user?.status
      },
      workspace,
      integrations,
      memories,
      reminders,
      tasks_count: tasks.length,
      tasks: tasks.map(t => ({
        id: t.id,
        intent: t.intent,
        status: t.status,
        risk: t.risk,
        plan_summary: t.plan?.summary,
        created_at: t.created_at
      })),
      audit_events: auditEvents
    };
  }
}

export const store = new Store();
