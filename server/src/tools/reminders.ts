// Project Orbit — Reminders Tool Implementation
// Implements PRD Section 4 (Journey D) & Section 6 (FR-05)

import { ToolRegistry, ToolDefinition } from './registry.js';
import { store } from '../db/store.js';
import { Reminder } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

export const reminderCreateTool: ToolDefinition = {
  name: 'reminder_create',
  description: 'Create a scheduled reminder with resolved date/time and user timezone.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 3000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      text: { type: 'string', description: 'Reminder text, e.g. "Call the accountant"' },
      dueAt: { type: 'string', description: 'Due date/time in ISO format' },
      timezone: { type: 'string', description: 'User timezone, e.g. "America/New_York"' }
    },
    required: ['text', 'dueAt']
  },
  execute: async (params, context) => {
    const user = store.getUser(context.userId);
    const tz = params.timezone || user?.timezone || 'America/New_York';

    const reminder: Reminder = {
      id: `rem_${uuidv4().substring(0, 8)}`,
      user_id: context.userId,
      text: params.text,
      due_at: params.dueAt,
      timezone: tz,
      status: 'PENDING',
      created_at: new Date().toISOString()
    };

    store.saveReminder(reminder);

    return {
      success: true,
      data: {
        reminderId: reminder.id,
        text: reminder.text,
        dueAt: reminder.due_at,
        timezone: reminder.timezone,
        status: reminder.status,
        formattedConfirmation: `Reminder saved: "${reminder.text}" for ${new Date(reminder.due_at).toLocaleString('en-US', { timeZone: tz })} (${tz}).`
      },
      provider_reference: reminder.id
    };
  }
};

export const reminderListTool: ToolDefinition = {
  name: 'reminder_list',
  description: 'List active and snoozed reminders for the current user.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 2000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      includeDelivered: { type: 'boolean', description: 'Whether to include already delivered reminders' }
    },
    required: []
  },
  execute: async (params, context) => {
    const allReminders = store.getReminders(context.userId);
    const filtered = params.includeDelivered
      ? allReminders
      : allReminders.filter(r => r.status === 'PENDING' || r.status === 'SNOOZED');

    return {
      success: true,
      data: {
        count: filtered.length,
        reminders: filtered
      }
    };
  }
};

export const reminderSnoozeTool: ToolDefinition = {
  name: 'reminder_snooze',
  description: 'Snooze a pending reminder by a specified number of minutes or hours.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 2000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      reminderId: { type: 'string', description: 'Reminder ID to snooze' },
      minutes: { type: 'number', description: 'Minutes to snooze (e.g. 60 for 1 hour)' }
    },
    required: ['reminderId', 'minutes']
  },
  execute: async (params, context) => {
    const userReminders = store.getReminders(context.userId);
    const reminder = userReminders.find(r => r.id === params.reminderId);

    if (!reminder) {
      return {
        success: false,
        error: `Reminder with ID ${params.reminderId} was not found.`
      };
    }

    const snoozeUntil = new Date(Date.now() + (params.minutes || 30) * 60 * 1000).toISOString();
    reminder.status = 'SNOOZED';
    reminder.snoozed_until = snoozeUntil;
    store.saveReminder(reminder);

    return {
      success: true,
      data: {
        reminderId: reminder.id,
        text: reminder.text,
        status: reminder.status,
        snoozedUntil: snoozeUntil
      }
    };
  }
};

export const reminderCancelTool: ToolDefinition = {
  name: 'reminder_cancel',
  description: 'Cancel an active reminder.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 2000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      reminderId: { type: 'string', description: 'Reminder ID to cancel' }
    },
    required: ['reminderId']
  },
  execute: async (params, context) => {
    const userReminders = store.getReminders(context.userId);
    const reminder = userReminders.find(r => r.id === params.reminderId);

    if (!reminder) {
      return {
        success: false,
        error: `Reminder ${params.reminderId} not found.`
      };
    }

    reminder.status = 'CANCELLED';
    store.saveReminder(reminder);

    return {
      success: true,
      data: {
        reminderId: reminder.id,
        status: 'CANCELLED',
        message: `Cancelled reminder: "${reminder.text}".`
      }
    };
  }
};

ToolRegistry.register(reminderCreateTool);
ToolRegistry.register(reminderListTool);
ToolRegistry.register(reminderSnoozeTool);
ToolRegistry.register(reminderCancelTool);
