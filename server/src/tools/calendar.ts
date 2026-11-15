// Project Orbit — Google Calendar Tool Implementation
// Implements PRD Section 4 (Journey B), Section 6 (FR-05, FR-06, FR-07)

import { ToolRegistry, ToolDefinition } from './registry.js';
import { store } from '../db/store.js';

interface CalendarEvent {
  id: string;
  title: string;
  startTime: string; // ISO
  endTime: string;   // ISO
  attendees: string[];
  htmlLink: string;
}

// In-memory calendar events database for the user
const INITIAL_CALENDAR: CalendarEvent[] = [
  {
    id: 'cal_existing_01',
    title: 'Weekly Leadership Standup',
    startTime: '2026-11-16T14:00:00Z',
    endTime: '2026-11-16T15:00:00Z',
    attendees: ['team@company.com'],
    htmlLink: 'https://calendar.google.com/calendar/event?eid=leadership01'
  },
  {
    id: 'cal_existing_02',
    title: 'Product Sprint Review',
    startTime: '2026-11-16T18:00:00Z',
    endTime: '2026-11-16T19:00:00Z',
    attendees: ['devs@company.com'],
    htmlLink: 'https://calendar.google.com/calendar/event?eid=sprintreview'
  }
];

let MOCK_CALENDAR: CalendarEvent[] = [...INITIAL_CALENDAR];

export function resetMockCalendar() {
  MOCK_CALENDAR = [...INITIAL_CALENDAR];
}

export const calendarCheckAvailabilityTool: ToolDefinition = {
  name: 'calendar_check_availability',
  description: 'Checks the user Google Calendar for conflicting events and proposes open slots.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 4000,
  retry_count: 2,
  required_scope: 'https://www.googleapis.com/auth/calendar.readonly',
  parameters: {
    type: 'object',
    properties: {
      targetDate: { type: 'string', description: 'Target date (YYYY-MM-DD)' },
      targetTime: { type: 'string', description: 'Proposed time (HH:MM) or "morning" / "afternoon"' },
      durationMinutes: { type: 'number', description: 'Meeting duration in minutes (default 30)' },
      timezone: { type: 'string', description: 'Timezone identifier (e.g. America/New_York)' }
    },
    required: ['targetDate']
  },
  execute: async (params, context) => {
    const integration = store.getIntegration(context.userId, 'google_workspace');
    if (!integration || integration.status !== 'CONNECTED') {
      return {
        success: false,
        error: 'Google Calendar integration is not connected.'
      };
    }

    const duration = params.durationMinutes || 30;
    const tz = params.timezone || 'America/New_York';

    // Parse target date and check for overlapping events
    let resolvedTime = (params.targetTime || '15:00').trim().toLowerCase();
    if (resolvedTime === 'morning') resolvedTime = '09:00';
    else if (resolvedTime === 'afternoon') resolvedTime = '14:00';
    else if (resolvedTime === 'evening') resolvedTime = '18:00';
    else if (!/^\d{2}:\d{2}$/.test(resolvedTime)) resolvedTime = '10:00';

    const requestedStart = new Date(`${params.targetDate}T${resolvedTime}:00Z`);
    const requestedEnd = new Date(requestedStart.getTime() + duration * 60 * 1000);

    const hasConflict = MOCK_CALENDAR.some(ev => {
      const evStart = new Date(ev.startTime);
      const evEnd = new Date(ev.endTime);
      return requestedStart < evEnd && requestedEnd > evStart;
    });

    if (hasConflict) {
      // Find alternative slot 1 hour later
      const altStart = new Date(requestedStart.getTime() + 60 * 60 * 1000);
      return {
        success: true,
        data: {
          available: false,
          conflictMessage: `Requested slot (${requestedStart.toISOString()}) conflicts with an existing calendar commitment.`,
          recommendedSlot: {
            start: altStart.toISOString(),
            end: new Date(altStart.getTime() + duration * 60 * 1000).toISOString(),
            timezone: tz
          }
        }
      };
    }

    return {
      success: true,
      data: {
        available: true,
        proposedSlot: {
          start: requestedStart.toISOString(),
          end: requestedEnd.toISOString(),
          durationMinutes: duration,
          timezone: tz
        }
      }
    };
  }
};

export const calendarCreateEventTool: ToolDefinition = {
  name: 'calendar_create_event',
  description: 'Creates a verified calendar event. Gated behind user approval.',
  risk_level: 'MEDIUM',
  requires_approval: true,
  timeout_ms: 6000,
  retry_count: 1,
  required_scope: 'https://www.googleapis.com/auth/calendar.events',
  parameters: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Event title' },
      startTime: { type: 'string', description: 'Start time ISO string' },
      endTime: { type: 'string', description: 'End time ISO string' },
      attendees: { type: 'string', description: 'Comma-separated attendee emails' },
      timezone: { type: 'string', description: 'Timezone' },
      description: { type: 'string', description: 'Event description / notes' }
    },
    required: ['title', 'startTime', 'endTime']
  },
  execute: async (params, context) => {
    const integration = store.getIntegration(context.userId, 'google_workspace');
    if (!integration || integration.status !== 'CONNECTED') {
      return {
        success: false,
        error: 'Google Calendar integration is disconnected.'
      };
    }

    // Re-verify conflicts immediately prior to execution
    const requestedStart = new Date(params.startTime);
    const requestedEnd = new Date(params.endTime);

    const hasConflict = MOCK_CALENDAR.some(ev => {
      const evStart = new Date(ev.startTime);
      const evEnd = new Date(ev.endTime);
      return requestedStart < evEnd && requestedEnd > evStart;
    });

    if (hasConflict) {
      return {
        success: false,
        error: 'Conflict detected during final booking: a conflicting event was booked in the interim.'
      };
    }

    const eventId = `gevt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const attendeesList = params.attendees
      ? params.attendees.split(',').map((s: string) => s.trim())
      : [];

    const newEvent: CalendarEvent = {
      id: eventId,
      title: params.title,
      startTime: params.startTime,
      endTime: params.endTime,
      attendees: attendeesList,
      htmlLink: `https://calendar.google.com/calendar/event?eid=${eventId}`
    };

    MOCK_CALENDAR.push(newEvent);

    return {
      success: true,
      data: {
        eventId: newEvent.id,
        title: newEvent.title,
        startTime: newEvent.startTime,
        endTime: newEvent.endTime,
        timezone: params.timezone || 'America/New_York',
        attendees: attendeesList,
        calendarLink: newEvent.htmlLink,
        status: 'CONFIRMED'
      },
      provider_reference: newEvent.id
    };
  }
};

ToolRegistry.register(calendarCheckAvailabilityTool);
ToolRegistry.register(calendarCreateEventTool);
