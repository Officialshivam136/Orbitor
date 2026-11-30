// Project Orbit — Google Calendar Tool Implementation
// Implements PRD Section 4 (Journey B), Section 6 (FR-05, FR-06, FR-07)

import { ToolRegistry, ToolDefinition } from './registry.js';
import { google } from 'googleapis';
import { store } from '../db/store.js';
import { GoogleOAuthManager } from '../integrations/google-oauth.js';

export const USER_TZ = () => process.env.USER_TIMEZONE || 'Asia/Kolkata';

/** UTC instant for a wall-clock date+time in an IANA timezone. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const guess = new Date(`${date}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(guess).reduce((a: any, p) => ((a[p.type] = p.value), a), {});
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return new Date(guess.getTime() - (asUtc - guess.getTime()));
}

export function todayInTz(tz: string = USER_TZ()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
}

/** Events overlapping [start,end): real Google Calendar when connected, sandbox list otherwise. */
export async function fetchEvents(userId: string, start: Date, end: Date): Promise<{ events: CalendarEvent[]; live: boolean }> {
  const auth = GoogleOAuthManager.getAuthorizedClient(userId);
  if (auth) {
    const cal = google.calendar({ version: 'v3', auth });
    const res = await cal.events.list({
      calendarId: 'primary', timeMin: start.toISOString(), timeMax: end.toISOString(),
      singleEvents: true, orderBy: 'startTime', maxResults: 50
    });
    const events: CalendarEvent[] = (res.data.items || [])
      .filter(e => e.status !== 'cancelled' && e.transparency !== 'transparent')
      .map(e => ({
        id: e.id || '',
        title: e.summary || '(No title)',
        // All-day events carry only a date
        startTime: e.start?.dateTime || zonedToUtc(e.start?.date || '', '00:00', USER_TZ()).toISOString(),
        endTime: e.end?.dateTime || zonedToUtc(e.end?.date || '', '00:00', USER_TZ()).toISOString(),
        attendees: (e.attendees || []).map(a => a.email || '').filter(Boolean),
        htmlLink: e.htmlLink || ''
      }));
    return { events, live: true };
  }
  if (process.env.ORBIT_MODE === 'PRODUCTION_CLOUD') {
    throw new Error('Google Calendar is not connected. Reply "connect google" to link it.');
  }
  return { events: MOCK_CALENDAR.filter(ev => new Date(ev.startTime) < end && new Date(ev.endTime) > start), live: false };
}

export interface CalendarEvent {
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
    const tz = params.timezone || USER_TZ();

    let resolvedTime = (params.targetTime || '15:00').trim().toLowerCase();
    if (resolvedTime === 'morning') resolvedTime = '09:00';
    else if (resolvedTime === 'afternoon') resolvedTime = '14:00';
    else if (resolvedTime === 'evening') resolvedTime = '18:00';
    else if (!/^d{2}:d{2}$/.test(resolvedTime)) resolvedTime = '10:00';

    const requestedStart = zonedToUtc(params.targetDate, resolvedTime, tz);
    const requestedEnd = new Date(requestedStart.getTime() + duration * 60 * 1000);

    let events: CalendarEvent[];
    try {
      ({ events } = await fetchEvents(context.userId, requestedStart, requestedEnd));
    } catch (e: any) {
      return { success: false, error: e.message };
    }

    if (events.length > 0) {
      const altStart = new Date(requestedStart.getTime() + 60 * 60 * 1000);
      return {
        success: true,
        data: {
          available: false,
          conflictMessage: `Requested slot (${requestedStart.toISOString()}) conflicts with "${events[0].title}".`,
          recommendedSlot: { start: altStart.toISOString(), end: new Date(altStart.getTime() + duration * 60 * 1000).toISOString(), timezone: tz }
        }
      };
    }
    return {
      success: true,
      data: { available: true, proposedSlot: { start: requestedStart.toISOString(), end: requestedEnd.toISOString(), durationMinutes: duration, timezone: tz } }
    };
  }
};

export const calendarListEventsTool: ToolDefinition = {
  name: 'calendar_list_events',
  description: "Lists the user's Google Calendar events for a day and computes free windows (09:00-19:00 local).",
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 8000,
  retry_count: 2,
  required_scope: 'https://www.googleapis.com/auth/calendar.readonly',
  parameters: {
    type: 'object',
    properties: {
      date: { type: 'string', description: 'Date (YYYY-MM-DD); defaults to today in the user timezone' },
      timezone: { type: 'string', description: 'IANA timezone' }
    },
    required: []
  },
  execute: async (params, context) => {
    const tz = params.timezone || USER_TZ();
    const date = params.date || todayInTz(tz);
    const dayStart = zonedToUtc(date, '00:00', tz);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    try {
      const { events, live } = await fetchEvents(context.userId, dayStart, dayEnd);
      const fmt = (iso: string) => new Intl.DateTimeFormat('en-IN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(iso));
      const items = events.map(e => ({
        title: e.title, start: fmt(e.startTime), end: fmt(e.endTime),
        allDay: new Date(e.endTime).getTime() - new Date(e.startTime).getTime() >= 24 * 3600 * 1000,
        attendees: e.attendees.length, link: e.htmlLink
      }));
      // Free windows between 09:00 and 19:00 local
      const workStart = zonedToUtc(date, '09:00', tz).getTime();
      const workEnd = zonedToUtc(date, '19:00', tz).getTime();
      const busy = events.map(e => [new Date(e.startTime).getTime(), new Date(e.endTime).getTime()]).sort((x, y) => x[0] - y[0]);
      const free: { start: string; end: string }[] = [];
      let cursor = workStart;
      for (const [s0, e0] of busy) {
        if (s0 > cursor && Math.min(s0, workEnd) - cursor >= 30 * 60 * 1000) free.push({ start: fmt(new Date(cursor).toISOString()), end: fmt(new Date(Math.min(s0, workEnd)).toISOString()) });
        cursor = Math.max(cursor, e0);
      }
      if (workEnd - cursor >= 30 * 60 * 1000) free.push({ start: fmt(new Date(cursor).toISOString()), end: fmt(new Date(workEnd).toISOString()) });
      return { success: true, data: { date, timezone: tz, live, events: items, freeWindows: free } };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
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

    const requestedStart = new Date(params.startTime);
    const requestedEnd = new Date(params.endTime);
    const tz = params.timezone || USER_TZ();
    const attendeesList: string[] = params.attendees
      ? params.attendees.split(',').map((x: string) => x.trim()).filter(Boolean)
      : [];

    // Re-verify conflicts immediately prior to execution
    let existing: CalendarEvent[];
    try {
      ({ events: existing } = await fetchEvents(context.userId, requestedStart, requestedEnd));
    } catch (e: any) {
      return { success: false, error: e.message };
    }
    if (existing.length > 0) {
      return { success: false, error: `Conflict detected during final booking with "${existing[0].title}".` };
    }

    let newEvent: CalendarEvent;
    const auth = GoogleOAuthManager.getAuthorizedClient(context.userId);
    if (auth) {
      const res = await google.calendar({ version: 'v3', auth }).events.insert({
        calendarId: 'primary',
        sendUpdates: attendeesList.length ? 'all' : 'none',
        requestBody: {
          summary: params.title,
          description: params.description,
          start: { dateTime: requestedStart.toISOString(), timeZone: tz },
          end: { dateTime: requestedEnd.toISOString(), timeZone: tz },
          attendees: attendeesList.map(email => ({ email }))
        }
      });
      newEvent = {
        id: res.data.id || '', title: params.title, startTime: params.startTime, endTime: params.endTime,
        attendees: attendeesList, htmlLink: res.data.htmlLink || ''
      };
    } else {
      const eventId = `gevt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      newEvent = {
        id: eventId, title: params.title, startTime: params.startTime, endTime: params.endTime,
        attendees: attendeesList, htmlLink: `https://calendar.google.com/calendar/event?eid=${eventId}`
      };
      MOCK_CALENDAR.push(newEvent);
    }

    return {
      success: true,
      data: {
        eventId: newEvent.id,
        title: newEvent.title,
        startTime: newEvent.startTime,
        endTime: newEvent.endTime,
        timezone: tz,
        attendees: attendeesList,
        calendarLink: newEvent.htmlLink,
        status: 'CONFIRMED'
      },
      provider_reference: newEvent.id
    };
  }
};

ToolRegistry.register(calendarCheckAvailabilityTool);
ToolRegistry.register(calendarListEventsTool);
ToolRegistry.register(calendarCreateEventTool);
