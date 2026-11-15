// Project Orbit — Gmail Tool Implementation
// Implements PRD Section 4 (Journey A), Section 6 (FR-05, FR-07), Section 7

import { ToolRegistry, ToolDefinition } from './registry.js';
import { PromptGuard } from '../orchestration/prompt-guard.js';
import { store } from '../db/store.js';

// Realistic mock mailbox threads for the demo user
const MOCK_INBOX = [
  {
    threadId: 'th_vendor_quote_99',
    messageId: 'msg_ext_vendor_881',
    from: 'quotes@industrial-supplies-hub.example.com',
    fromName: 'Sarah Jenkins (Industrial Supplies Hub)',
    to: 'alex.founder@company.com',
    subject: 'Quotation #Q-84920: Office Ergonomic Desks and Acoustic Partitions',
    date: '2026-11-12T14:30:00Z',
    snippet: 'Hi Alex, attached is the revised commercial quote for the 15 motorized sit-stand desks...',
    body: 'Hi Alex,\n\nFollowing up on our call on Tuesday, attached is the revised quote for the 15 motorized desks and acoustic dividers. Total comes to $6,450 including delivery.\nLet us know if the lead time works for your December move-in.\n\nBest regards,\nSarah Jenkins\nSenior Accounts Manager'
  },
  {
    threadId: 'th_client_proposal_44',
    messageId: 'msg_ext_client_112',
    from: 'david@zenithpartners.example.com',
    fromName: 'David Lee',
    to: 'alex.founder@company.com',
    subject: 'Q4 Contract Renewal and Service Level Agreement',
    date: '2026-11-13T09:15:00Z',
    snippet: 'Hi Alex, we reviewed the renewal terms and have a couple questions regarding...',
    body: 'Hi Alex,\nWe reviewed the proposed SLA. Can we do a quick 20-min sync tomorrow to finalize?\nThanks, David'
  }
];

// Sent messages ledger to ensure idempotency (FR-07)
const sentMessageCache = new Map<string, { providerMessageId: string; sentAt: string }>();

export const gmailSearchAndSummarizeTool: ToolDefinition = {
  name: 'gmail_search_and_summarize',
  description: 'Search authorized email inbox for relevant vendor or client threads and summarize context.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 5000,
  retry_count: 2,
  required_scope: 'https://www.googleapis.com/auth/gmail.readonly',
  parameters: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Search keywords, e.g. "vendor pending quote", "David contract"' },
      limit: { type: 'number', description: 'Maximum emails to scan (default 5, bounded)' }
    },
    required: ['query']
  },
  execute: async (params, context) => {
    const integration = store.getIntegration(context.userId, 'google_workspace');
    if (!integration || integration.status !== 'CONNECTED') {
      return {
        success: false,
        error: 'Google Workspace integration is not connected. Please connect in Settings console.'
      };
    }

    const q = (params.query || '').toLowerCase();
    const matches = MOCK_INBOX.filter(
      item =>
        item.subject.toLowerCase().includes(q) ||
        item.from.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        (q.includes('quote') && item.subject.toLowerCase().includes('quote')) ||
        (q.includes('vendor') && item.from.toLowerCase().includes('supplies'))
    );

    if (matches.length === 0) {
      return {
        success: true,
        data: {
          matchedCount: 0,
          summary: `No emails found matching query "${params.query}".`
        }
      };
    }

    const topThread = matches[0];
    // Apply prompt injection check on untrusted email body
    const guard = PromptGuard.inspect(topThread.body, 'EMAIL_BODY');
    if (!guard.isSafe) {
      return {
        success: false,
        error: 'Untrusted content warning: Email body contained suspicious override instructions.'
      };
    }

    return {
      success: true,
      data: {
        matchedCount: matches.length,
        threadId: topThread.threadId,
        subject: topThread.subject,
        vendor: topThread.fromName,
        vendorEmail: topThread.from,
        date: topThread.date,
        snippet: topThread.snippet,
        sanitizedSummary: `Found thread "${topThread.subject}" from ${topThread.fromName}. They provided quotation #Q-84920 ($6,450) and asked for confirmation on lead times.`
      },
      provider_reference: topThread.threadId
    };
  }
};

export const gmailDraftReplyTool: ToolDefinition = {
  name: 'gmail_draft_reply',
  description: 'Prepares a polished draft reply for user review without sending.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 3000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      threadId: { type: 'string', description: 'Thread ID to reply to' },
      recipient: { type: 'string', description: 'Recipient email address' },
      subject: { type: 'string', description: 'Email subject' },
      tone: { type: 'string', description: 'Tone of response, e.g. "polite", "urgent", "concise"' },
      customInstructions: { type: 'string', description: 'Specific points to include' }
    },
    required: ['recipient', 'subject']
  },
  execute: async (params) => {
    const draftBody =
      `Hi Sarah,\n\n` +
      `Thank you for following up with the revised quote for the desks and acoustic partitions.\n\n` +
      `Our team has reviewed the quotation (#Q-84920) and we would like to proceed with the proposed December delivery timeline. Could you please confirm the final payment milestones and expected ship date?\n\n` +
      `Best regards,\n` +
      `Alex`;

    return {
      success: true,
      data: {
        draftId: `draft_${Date.now()}`,
        recipient: params.recipient,
        subject: params.subject.startsWith('Re:') ? params.subject : `Re: ${params.subject}`,
        body: draftBody
      }
    };
  }
};

export const gmailSendEmailTool: ToolDefinition = {
  name: 'gmail_send_email',
  description: 'Sends an email via Google Workspace. HIGH RISK: Must only be called after explicit verified approval.',
  risk_level: 'HIGH',
  requires_approval: true,
  timeout_ms: 8000,
  retry_count: 1,
  required_scope: 'https://www.googleapis.com/auth/gmail.send',
  parameters: {
    type: 'object',
    properties: {
      recipient: { type: 'string', description: 'Verified recipient email' },
      subject: { type: 'string', description: 'Subject line' },
      body: { type: 'string', description: 'Exact message body approved by user' },
      idempotencyKey: { type: 'string', description: 'Unique hash/nonce preventing duplicate sends' }
    },
    required: ['recipient', 'subject', 'body', 'idempotencyKey']
  },
  execute: async (params, context) => {
    // Idempotency check (FR-07)
    if (sentMessageCache.has(params.idempotencyKey)) {
      const cached = sentMessageCache.get(params.idempotencyKey)!;
      return {
        success: true,
        data: {
          status: 'ALREADY_SENT',
          providerMessageId: cached.providerMessageId,
          recipient: params.recipient,
          sentAt: cached.sentAt,
          note: 'Idempotent replay detected: message was previously sent once.'
        },
        provider_reference: cached.providerMessageId
      };
    }

    const integration = store.getIntegration(context.userId, 'google_workspace');
    if (!integration || integration.status !== 'CONNECTED') {
      return {
        success: false,
        error: 'Google Workspace OAuth disconnected or revoked.'
      };
    }

    // Simulate official Gmail API call: POST https://gmail.googleapis.com/gmail/v1/users/me/messages/send
    const providerMessageId = `gmsg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const sentAt = new Date().toISOString();

    sentMessageCache.set(params.idempotencyKey, { providerMessageId, sentAt });

    return {
      success: true,
      data: {
        status: 'SENT',
        providerMessageId,
        recipient: params.recipient,
        subject: params.subject,
        sentAt,
        threadId: 'th_vendor_quote_99'
      },
      provider_reference: providerMessageId
    };
  }
};

ToolRegistry.register(gmailSearchAndSummarizeTool);
ToolRegistry.register(gmailDraftReplyTool);
ToolRegistry.register(gmailSendEmailTool);
