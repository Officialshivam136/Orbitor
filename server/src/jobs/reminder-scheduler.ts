// Project Orbit — Background Reminder Scheduler & Notification Worker
// Implements PRD Section 4 (Journey D & Reminders), Section 6 (FR-11), Section 8

import { v4 as uuidv4 } from 'uuid';
import { store } from '../db/store.js';
import { WhatsAppAdapter } from '../channels/whatsapp-adapter.js';

export class ReminderScheduler {
  private static timer: NodeJS.Timeout | null = null;
  private static isRunning = false;

  static start(intervalMs: number = 10000) {
    if (this.timer) return;
    this.timer = setInterval(() => this.checkDueReminders(), intervalMs);
    console.log(`⏰ Reminder scheduler running (polling every ${intervalMs / 1000}s)`);
  }

  static stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  static async checkDueReminders() {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      const dueReminders = store.getDueReminders();

      for (const reminder of dueReminders) {
        const user = store.getUser(reminder.user_id);
        if (!user || user.status === 'PAUSED') continue;

        const workspace = store.getWorkspaceByUserId(user.id);
        // Prefer the user's WhatsApp chat; otherwise their most recently active conversation
        const userConvs = store.getConversationsByUser(user.id);
        const targetConv = userConvs.find(c => c.channel === 'whatsapp') || userConvs[0];
        const conv = targetConv?.id || 'conv_orbit_demo_01';

        // Check quiet hours (FR-11)
        if (workspace?.settings.quiet_hours_enabled) {
          const nowHour = new Date().getHours();
          const startHour = parseInt(workspace.settings.quiet_hours_start.split(':')[0], 10);
          const endHour = parseInt(workspace.settings.quiet_hours_end.split(':')[0], 10);

          const isQuiet = startHour > endHour
            ? (nowHour >= startHour || nowHour < endHour)
            : (nowHour >= startHour && nowHour < endHour);

          if (isQuiet) {
            // Defer reminder delivery during quiet hours
            continue;
          }
        }

        // Deliver reminder notification
        const reminderMessage = store.saveMessage({
          id: `msg_rem_del_${uuidv4().substring(0, 8)}`,
          conversation_id: conv,
          direction: 'OUTBOUND',
          type: 'TEXT',
          content: `⏰ *Scheduled Reminder:* "${reminder.text}"\n\n_Reply "Snooze 1h" or "Done"_`,
          timestamp: new Date().toISOString()
        });

        // Push to the real WhatsApp chat. Meta only allows free-form messages within 24h of the
        // user's last message, so a failure is recorded rather than retried every tick.
        let delivery: { sent: boolean; skipped?: boolean; error?: string } = { sent: false, skipped: true };
        if (targetConv?.channel === 'whatsapp') {
          delivery = await WhatsAppAdapter.sendWhatsAppMessage(targetConv.external_thread_id, reminderMessage);
        }

        reminder.status = 'DELIVERED';
        reminder.delivered_at = new Date().toISOString();
        store.saveReminder(reminder);

        store.addAuditEvent({
          id: `aud_${uuidv4().substring(0, 8)}`,
          user_id: user.id,
          actor: 'SYSTEM',
          action: delivery.error ? 'REMINDER_WHATSAPP_FAILED' : 'REMINDER_DELIVERED',
          status: delivery.error ? 'WARNING' : 'SUCCESS',
          payload_summary: delivery.error
            ? `Reminder "${reminder.text}" saved to chat but WhatsApp delivery failed: ${delivery.error}`
            : `Delivered reminder "${reminder.text}" to ${user.phone_masked}${delivery.sent ? ' via WhatsApp' : ''}`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error('Error in reminder scheduler tick:', err);
    } finally {
      this.isRunning = false;
    }
  }
}
