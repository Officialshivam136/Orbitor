// Project Orbit — Webhook Routes (Meta WhatsApp Cloud API)
// Implements PRD Section 6 (FR-01, FR-07), Section 7, Section 8

import { Router, Request, Response } from 'express';
import { WhatsAppAdapter } from '../channels/whatsapp-adapter.js';

export const webhookRouter = Router();

// 1. Meta Webhook Verification Handshake
webhookRouter.get('/whatsapp', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'] as string;
  const token = req.query['hub.verify_token'] as string;
  const challenge = req.query['hub.challenge'] as string;

  const result = WhatsAppAdapter.handleVerificationChallenge({ mode, token, challenge });
  res.status(result.status).send(result.body);
});

// 2. Inbound WhatsApp Cloud API messages
webhookRouter.post('/whatsapp', async (req: Request, res: Response) => {
  const signature = req.headers['x-hub-signature-256'] as string;
  const rawBodyString: string = (req as any).rawBody ? (req as any).rawBody.toString('utf8') : JSON.stringify(req.body);

  const result = await WhatsAppAdapter.handleWebhookPayload(req.body, rawBodyString, signature);
  res.status(result.status).send(result.body);
});

// 3. Webhook simulation endpoint for live dashboard / integration tests
webhookRouter.post('/simulate', async (req: Request, res: Response) => {
  // Simulation bypasses signature checks, so it only exists in sandbox mode
  if (process.env.ORBIT_MODE === 'PRODUCTION_CLOUD') {
    return res.status(404).send('Not found');
  }
  const { from, text, messageId, duplicate } = req.body;
  const msgId = duplicate ? 'sim_dup_msg_001' : (messageId || `sim_msg_${Date.now()}`);

  const simulatedPayload = {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'wh_entry_01',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: { display_phone_number: '+15550192834', phone_number_id: 'pn_01' },
              contacts: [{ profile: { name: 'Alex' }, wa_id: from || '15550192834' }],
              messages: [
                {
                  from: from || '15550192834',
                  id: msgId,
                  timestamp: Math.floor(Date.now() / 1000).toString(),
                  type: 'text',
                  text: { body: text || 'Hello Orbit' }
                }
              ]
            }
          }
        ]
      }
    ]
  };

  const result = await WhatsAppAdapter.handleWebhookPayload(
    simulatedPayload,
    JSON.stringify(simulatedPayload)
  );

  res.json({ success: true, webhookResponse: result, messageId: msgId });
});
