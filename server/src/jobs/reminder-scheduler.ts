// Project Orbit — Background Reminder Scheduler & Notification Worker
// Implements PRD Section 4 (Journey D & Reminders), Section 6 (FR-11), Section 8

import { v4 as uuidv4 } from 'uuid';
import { store } from '../db/store.js';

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
        const conv = Object.values(store.getTasksByUser(user.id))[0]?.conversation_id ||
          Object.values(store.getMemories(user.id))[0]?.id ||
          `conv_orbit_demo_01`;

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
        store.saveMessage({
          id: `msg_rem_del_${uuidv4().substring(0, 8)}`,
          conversation_id: conv,
          direction: 'OUTBOUND',
          type: 'TEXT',
          content: `⏰ *Scheduled Reminder:* "${reminder.text}"\n\n_Reply "Snooze 1h" or "Done"_`,
          timestamp: new Date().toISOString()
        });

        reminder.status = 'DELIVERED';
        reminder.delivered_at = new Date().toISOString();
        store.saveReminder(reminder);

        store.addAuditEvent({
          id: `aud_${uuidv4().substring(0, 8)}`,
          user_id: user.id,
          actor: 'SYSTEM',
          action: 'REMINDER_DELIVERED',
          status: 'SUCCESS',
          payload_summary: `Delivered reminder "${reminder.text}" to ${user.phone_masked}`,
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
