// Project Orbit — WhatsApp Cloud API Channel Adapter
// Implements PRD Section 6 FR-01, FR-07, Section 7, Section 8

import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { store } from '../db/store.js';
import { AgentOrchestrator } from '../orchestration/state-machine.js';
import { User, Conversation } from '../types/index.js';
import { VoiceTranscriber } from '../tools/voice.js';
import { DEFAULT_INSTALLED_APPS } from '../db/seed.js';

export class WhatsAppAdapter {
  // Read lazily so values from .env are always picked up
  private static get VERIFY_TOKEN() { return process.env.WHATSAPP_VERIFY_TOKEN || 'orbit_pilot_verify_token_2026'; }
  private static get APP_SECRET() { return process.env.WHATSAPP_APP_SECRET || 'orbit_app_secret_demo'; }
  private static get IS_PRODUCTION() { return process.env.ORBIT_MODE === 'PRODUCTION_CLOUD'; }

  /** Digits-only numbers from OWNER_WHATSAPP_NUMBER (comma-separated allowed) */
  private static get ALLOWED_NUMBERS(): string[] {
    return (process.env.OWNER_WHATSAPP_NUMBER || '')
      .split(',')
      .map(n => n.replace(/\D/g, ''))
      .filter(Boolean);
  }

  /**
   * Downloads binary audio buffer from Meta Graph API using permanent token
   */
  private static async downloadWhatsAppMedia(mediaId?: string): Promise<Buffer> {
    const token = this.IS_PRODUCTION ? (process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_CLOUD_API_TOKEN) : undefined; // dummy keys never reach Meta in sandbox
    if (token && mediaId) {
      try {
        const metaRes = await fetch(`https://graph.facebook.com/v19.0/${mediaId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (metaRes.ok) {
          const metaJson: any = await metaRes.json();
          if (metaJson.url) {
            const mediaRes = await fetch(metaJson.url, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (mediaRes.ok) {
              const arrayBuf = await mediaRes.arrayBuffer();
              return Buffer.from(arrayBuf);
            }
          }
        }
      } catch (err) {
        console.warn('Failed to download audio media from Meta API, using local voice buffer:', err);
      }
    }
    return Buffer.from('mock_voice_note_audio_bytes');
  }

  /**
   * Immediately marks incoming message as read (blue ticks) within 200ms
   */
  private static async markMessageAsRead(messageId?: string) {
    const token = this.IS_PRODUCTION ? (process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_CLOUD_API_TOKEN) : undefined; // dummy keys never reach Meta in sandbox
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (token && phoneId && messageId) {
      try {
        await fetch(`https://graph.facebook.com/v19.0/${phoneId}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            status: 'read',
            message_id: messageId
          })
        });
      } catch (err) {
        // non-blocking
      }
    }
  }

  /**
   * Dispatches outbound message or interactive buttons to Meta Cloud API
   */
  static async sendWhatsAppMessage(
    toPhone: string,
    message: any
  ): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
    const token = this.IS_PRODUCTION ? (process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_CLOUD_API_TOKEN) : undefined; // dummy keys never reach Meta in sandbox
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!token || !phoneId) return { sent: false, skipped: true }; // In simulator mode, skip external Meta call

    const normalizedTo = toPhone.replace(/^\+/, '');
    const url = `https://graph.facebook.com/v19.0/${phoneId}/messages`;

    let payload: any = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: normalizedTo
    };

    if (message.type === 'INTERACTIVE_LIST' && message.metadata?.list) {
      payload.type = 'interactive';
      payload.interactive = {
        type: 'list',
        header: { type: 'text', text: message.metadata.list.title },
        body: { text: message.content },
        action: {
          button: message.metadata.list.buttonText,
          sections: message.metadata.list.sections
        }
      };
    } else if (message.type === 'UPI_PAYMENT_REQUEST') {
      const upiPay = message.metadata?.upi_payment;
      const bodyText = upiPay
        ? `${message.content}\n\n📲 *Instant UPI Intent Link:*\n${upiPay.upiUri}`
        : message.content;
      payload.type = 'interactive';
      payload.interactive = {
        type: 'button',
        body: { text: bodyText },
        action: {
          buttons: (message.metadata?.buttons || [
            { id: 'btn_approve', title: '✅ Authorize & Pay' },
            { id: 'btn_deny', title: '❌ Deny' }
          ]).map((b: any) => ({
            type: 'reply',
            reply: { id: b.id, title: b.title }
          }))
        }
      };
    } else if (message.type === 'INTERACTIVE_BUTTONS' && message.metadata?.buttons) {
      payload.type = 'interactive';
      payload.interactive = {
        type: 'button',
        body: { text: message.content },
        action: {
          buttons: message.metadata.buttons.map((b: any) => ({
            type: 'reply',
            reply: { id: b.id, title: b.title }
          }))
        }
      };
    } else {
      payload.type = 'text';
      payload.text = { preview_url: false, body: message.content };
    }

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        // e.g. code 131047 = outside the 24-hour customer-service window, 190 = expired token
        const body: any = await res.json().catch(() => ({}));
        const error = `Meta API ${res.status}${body?.error?.code ? ` (code ${body.error.code})` : ''}: ${body?.error?.message || 'send failed'}`;
        console.warn('WhatsApp send rejected:', error);
        return { sent: false, error };
      }
      return { sent: true };
    } catch (err: any) {
      console.warn('Failed to send outbound WhatsApp message via Cloud API:', err);
      return { sent: false, error: String(err?.message || err) };
    }
  }

  /**
   * Handles Meta webhook verification challenge (GET /webhook)
   */
  static handleVerificationChallenge(params: {
    mode?: string;
    token?: string;
    challenge?: string;
  }): { status: number; body: string } {
    if (params.mode === 'subscribe' && params.token === this.VERIFY_TOKEN) {
      return { status: 200, body: params.challenge || '' };
    }
    return { status: 403, body: 'Verification token mismatch' };
  }

  /**
   * Validates X-Hub-Signature-256 HMAC header
   */
  static verifySignature(rawPayload: string, signatureHeader?: string): boolean {
    // Fail closed in production; only sandbox/test runs may omit the header
    if (!signatureHeader) return !this.IS_PRODUCTION;
    const expected = Buffer.from('sha256=' + crypto.createHmac('sha256', this.APP_SECRET).update(rawPayload).digest('hex'));
    const provided = Buffer.from(signatureHeader);
    return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
  }

  /**
   * Handles inbound webhook payload from WhatsApp Cloud API (POST /webhook)
   */
  static async handleWebhookPayload(payload: any, rawBodyString: string, signature?: string) {
    // 1. Signature check
    if (!this.verifySignature(rawBodyString, signature)) {
      store.saveWebhookEvent({
        id: `wh_${uuidv4().substring(0, 8)}`,
        event_id: `sig_err_${Date.now()}`,
        channel: 'whatsapp',
        raw_payload: payload,
        received_at: new Date().toISOString(),
        processed: false,
        status: 'SIGNATURE_INVALID'
      });
      return { status: 401, body: 'Invalid signature' };
    }

    const entry = payload?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const message = value?.messages?.[0];

    if (!message) {
      // Could be status update / delivery receipt
      return { status: 200, body: 'EVENT_RECEIVED' };
    }

    const externalMessageId = message.id;
    const fromPhone = message.from; // e.g. "15550192834"
    // Owner allowlist: ignore everyone else. Production refuses all senders until an owner is configured.
    const allowed = this.ALLOWED_NUMBERS;
    const senderDigits = String(fromPhone || '').replace(/\D/g, '');
    if ((allowed.length > 0 && !allowed.includes(senderDigits)) || (allowed.length === 0 && this.IS_PRODUCTION)) {
      console.warn(`Ignored WhatsApp message from non-allowlisted sender ***${senderDigits.slice(-4)}`);
      return { status: 200, body: 'IGNORED' };
    }

    // Button taps arrive with titles like "✅ Approve & Send"; map stable button ids to plain commands
    const buttonId: string | undefined = message.interactive?.button_reply?.id;
    let messageText = buttonId === 'btn_approve' ? 'approve'
      : buttonId === 'btn_deny' ? 'deny'
      : message.text?.body || message.interactive?.button_reply?.title || message.interactive?.list_reply?.title || '';

    // Handle incoming voice note from WhatsApp (PRD P2: Audio to text transcription via Multimodal LLM)
    if (message.type === 'audio' || message.type === 'voice') {
      const audioObj = message.audio || message.voice;
      const mediaId = audioObj?.id;
      const mimeType = audioObj?.mime_type || 'audio/ogg';
      const audioBuffer = await this.downloadWhatsAppMedia(mediaId);
      const transcription = await VoiceTranscriber.transcribeAudio(audioBuffer, mimeType);
      messageText = transcription.text;
    }

    // 2. Idempotency Check (FR-07)
    const existingEvent = store.getWebhookEvent(externalMessageId);
    if (existingEvent) {
      // Duplicate webhook retry detected — ignore processing to avoid duplicate action
      return { status: 200, body: 'DUPLICATE_IGNORED' };
    }

    store.saveWebhookEvent({
      id: `wh_${uuidv4().substring(0, 8)}`,
      event_id: externalMessageId,
      channel: 'whatsapp',
      raw_payload: payload,
      received_at: new Date().toISOString(),
      processed: true,
      status: 'PROCESSED'
    });

    // 3. Identity and Channel Binding (FR-01)
    let user = store.findUserByPhone(fromPhone);
    let conv: Conversation | undefined;

    if (!user) {
      // Check if user is known by format variations
      const normalizedPhone = fromPhone.startsWith('+') ? fromPhone : `+${fromPhone}`;
      user = store.findUserByPhone(normalizedPhone);
    }

    if (!user) {
      // Safe Onboarding for unknown senders (FR-01)
      const newUserId = `usr_${uuidv4().substring(0, 8)}`;
      const phoneHash = crypto.createHash('sha256').update(fromPhone).digest('hex');
      const now = new Date().toISOString();

      user = {
        id: newUserId,
        phone_hash: phoneHash,
        phone_masked: `+${fromPhone.substring(0, 3)}•••${fromPhone.slice(-4)}`,
        locale: 'en-US',
        timezone: 'Asia/Kolkata',
        wallet_balance_inr: 1500,
        installed_apps: DEFAULT_INSTALLED_APPS,
        status: 'ACTIVE',
        created_at: now,
        updated_at: now
      };
      store.saveUser(user);

      const convId = `conv_${uuidv4().substring(0, 8)}`;
      conv = store.saveConversation({
        id: convId,
        user_id: user.id,
        channel: 'whatsapp',
        external_thread_id: fromPhone,
        last_interaction_at: now
      });

      // Send initial welcome greeting
      await this.sendWhatsAppMessage(fromPhone, {
        type: 'TEXT',
        content: `👋 *Welcome to Project Orbit!* I am your autonomous AI assistant connected to your smartphone.\n\nYou can ask me to:\n✈️ Find flights & hold seats\n⚡ Order groceries from Zepto & Blinkit\n🎟️ Book tickets on BookMyShow\n✉️ Draft emails & sync Google Calendar\n\nHow can I help you right now?`
      });
    }

    // Find or create conversation
    if (!conv) {
      conv = store.getConversationByThread(user.id, fromPhone);
    }
    if (!conv) {
      conv = store.saveConversation({
        id: `conv_${uuidv4().substring(0, 8)}`,
        user_id: user.id,
        channel: 'whatsapp',
        external_thread_id: fromPhone,
        last_interaction_at: new Date().toISOString()
      });
    }

    // 0. Instant read receipt acknowledgment (< 200ms)
    this.markMessageAsRead(externalMessageId);

    // 4. Pass into Orchestration State Machine
    const result = await AgentOrchestrator.handleInboundMessage({
      userId: user.id,
      conversationId: conv.id,
      channel: 'whatsapp',
      text: messageText,
      externalMessageId
    });

    // 5. Send outbound message/buttons to Meta Cloud API
    await this.sendWhatsAppMessage(fromPhone, result.replyMessage);

    return { status: 200, body: 'PROCESSED' };
  }
}
