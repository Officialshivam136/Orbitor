// Project Orbit — Real-Time Event Bus (Server-Sent Events)
// Delivers zero-latency live updates to the Web Console

import { Response } from 'express';

export type EventType =
  | 'MESSAGE_CREATED'
  | 'TASK_UPDATED'
  | 'APPROVAL_CREATED'
  | 'APPROVAL_DECIDED'
  | 'REMINDER_UPDATED'
  | 'AUDIT_LOG_ENTRY'
  | 'INTEGRATION_STATUS_CHANGED'
  | 'CONVERSATION_RESET';

export interface SystemEvent {
  type: EventType;
  payload: any;
  timestamp: string;
}

class EventBus {
  private clients: Set<Response> = new Set();

  registerClient(res: Response) {
    this.clients.add(res);

    // Initial keepalive ping
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: new Date().toISOString() })}\n\n`);

    res.on('close', () => {
      this.clients.delete(res);
    });
  }

  broadcast(type: EventType, payload: any) {
    const event: SystemEvent = {
      type,
      payload,
      timestamp: new Date().toISOString()
    };

    const data = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of this.clients) {
      try {
        client.write(data);
      } catch (err) {
        this.clients.delete(client);
      }
    }
  }

  getClientCount(): number {
    return this.clients.size;
  }
}

export const eventBus = new EventBus();
