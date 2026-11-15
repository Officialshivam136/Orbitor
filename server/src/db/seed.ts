import crypto from 'crypto';
import { store } from './store.js';
import { User, Workspace, Integration, Conversation, MemoryItem, Reminder, InstalledApp } from '../types/index.js';

export const DEMO_USER_PHONE = '+15550192834';
export const DEMO_USER_ID = 'usr_orbit_demo_01';
export const DEMO_WORKSPACE_ID = 'ws_orbit_demo_01';
export const DEMO_CONVERSATION_ID = 'conv_orbit_demo_01';

export const DEFAULT_INSTALLED_APPS: InstalledApp[] = [
  {
    id: 'app_zepto',
    name: 'Zepto',
    category: 'QUICK_COMMERCE',
    installed: true,
    app_version: 'v5.12.0',
    icon_emoji: '⚡',
    default_payment: 'UPI',
    linked_account: 'Connected (+91 98765 43210)'
  },
  {
    id: 'app_blinkit',
    name: 'Blinkit',
    category: 'QUICK_COMMERCE',
    installed: true,
    app_version: 'v4.8.2',
    icon_emoji: '🟡',
    default_payment: 'WALLET',
    linked_account: 'Connected (+91 98765 43210)'
  },
  {
    id: 'app_skyscanner',
    name: 'Skyscanner',
    category: 'TRAVEL_FLIGHTS',
    installed: true,
    app_version: 'v7.4.1',
    icon_emoji: '✈️',
    default_payment: 'UPI',
    linked_account: 'Verified Travel ID'
  },
  {
    id: 'app_bookmyshow',
    name: 'BookMyShow',
    category: 'ENTERTAINMENT',
    installed: true,
    app_version: 'v14.0.1',
    icon_emoji: '🎟️',
    default_payment: 'WALLET',
    linked_account: 'Balance: ₹1,500'
  },
  {
    id: 'app_irctc',
    name: 'IRCTC Rail Connect',
    category: 'TRAVEL_FLIGHTS',
    installed: true,
    app_version: 'v4.1.9',
    icon_emoji: '🚆',
    default_payment: 'UPI',
    linked_account: 'IRCTC User: alex_travels'
  },
  {
    id: 'app_uber',
    name: 'Uber',
    category: 'MOBILITY',
    installed: true,
    app_version: 'v4.490.0',
    icon_emoji: '🚗',
    default_payment: 'UPI',
    linked_account: 'Rating: 4.88 ★'
  },
  {
    id: 'app_zomato',
    name: 'Zomato',
    category: 'FOOD',
    installed: true,
    app_version: 'v18.2.0',
    icon_emoji: '🍔',
    default_payment: 'UPI',
    linked_account: 'Zomato Gold Active'
  }
];

export function initializeDatabase() {
  let existingUser = store.getUser(DEMO_USER_ID);

  if (existingUser) {
    let changed = false;
    if (existingUser.wallet_balance_inr === undefined) {
      existingUser.wallet_balance_inr = 1500;
      changed = true;
    }
    if (!existingUser.installed_apps || existingUser.installed_apps.length === 0) {
      existingUser.installed_apps = DEFAULT_INSTALLED_APPS;
      changed = true;
    }
    if (changed) {
      store.saveUser(existingUser);
    }
  }

  if (!existingUser) {
    const phoneHash = crypto.createHash('sha256').update(DEMO_USER_PHONE).digest('hex');
    const now = new Date().toISOString();

    const user: User = {
      id: DEMO_USER_ID,
      phone_hash: phoneHash,
      phone_masked: '+1 (555) •••-2834',
      locale: 'en-US',
      timezone: 'America/New_York',
      status: 'ACTIVE',
      wallet_balance_inr: 1500, // BookMyShow / District Wallet Balance (₹1,500)
      installed_apps: DEFAULT_INSTALLED_APPS,
      created_at: now,
      updated_at: now
    };
    store.saveUser(user);

    const workspace: Workspace = {
      id: DEMO_WORKSPACE_ID,
      owner_user_id: user.id,
      plan: 'FREE_PILOT',
      settings: {
        quiet_hours_enabled: false,
        quiet_hours_start: '22:00',
        quiet_hours_end: '08:00',
        notifications_enabled: true,
        require_approval_all_external: true
      },
      created_at: now
    };
    store.saveWorkspace(workspace);

    const integration: Integration = {
      id: 'int_google_01',
      user_id: user.id,
      provider: 'google_workspace',
      scopes: [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send',
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/calendar.readonly'
      ],
      token_ref: 'sec_tok_gsuite_live_ref',
      status: 'CONNECTED',
      account_email: 'alex.founder@company.com',
      connected_at: now
    };
    store.saveIntegration(integration);

    const conversation: Conversation = {
      id: DEMO_CONVERSATION_ID,
      user_id: user.id,
      channel: 'whatsapp',
      external_thread_id: DEMO_USER_PHONE,
      last_interaction_at: now
    };
    store.saveConversation(conversation);

    // Initial user preferences (PRD Section 4: Memory Controls)
    const memories: MemoryItem[] = [
      {
        id: 'mem_01',
        user_id: user.id,
        category: 'PREFERENCE',
        key: 'preferred_meeting_duration',
        value: '30 minutes default, mornings preferred',
        source: 'USER_EXPLICIT',
        consent: true,
        created_at: now
      },
      {
        id: 'mem_02',
        user_id: user.id,
        category: 'CONTACT',
        key: 'primary_vendor_email',
        value: 'quotes@industrial-supplies-hub.example.com (Contact: Sarah Jenkins)',
        source: 'USER_EXPLICIT',
        consent: true,
        created_at: now
      },
      {
        id: 'mem_03',
        user_id: user.id,
        category: 'CONSTRAINT',
        key: 'laptop_budget',
        value: '$1,500 USD max for hardware upgrades',
        source: 'USER_EXPLICIT',
        consent: true,
        created_at: now
      }
    ];
    memories.forEach(m => store.saveMemory(m));

    // Sample initial reminder
    const tomorrow10am = new Date();
    tomorrow10am.setDate(tomorrow10am.getDate() + 1);
    tomorrow10am.setHours(10, 0, 0, 0);

    const reminder: Reminder = {
      id: 'rem_01',
      user_id: user.id,
      text: 'Call the accountant regarding Q4 quarterly tax prep',
      due_at: tomorrow10am.toISOString(),
      timezone: 'America/New_York',
      status: 'PENDING',
      created_at: now
    };
    store.saveReminder(reminder);

    // Seed welcome message
    store.saveMessage({
      id: 'msg_welcome_01',
      conversation_id: DEMO_CONVERSATION_ID,
      direction: 'OUTBOUND',
      type: 'TEXT',
      content: '👋 Hi Alex! I am Orbit, your personal assistant on WhatsApp. I can help with email follow-ups, scheduling, web research, and reminders. All external actions require your explicit approval. What can I do for you today?',
      timestamp: now
    });

    store.addAuditEvent({
      id: 'aud_seed_01',
      user_id: user.id,
      actor: 'SYSTEM',
      action: 'WORKSPACE_INITIALIZED',
      status: 'SUCCESS',
      payload_summary: 'Project Orbit workspace provisioned for pilot user with Google Workspace integration connected.',
      timestamp: now
    });

    console.log('Database seeded with demo user:', user.phone_masked);
  }
}
