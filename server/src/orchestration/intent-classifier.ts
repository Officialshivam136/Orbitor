// Project Orbit — Intent and Task Understanding
// Implements PRD Section 4 (P0 Intent & Task Understanding), Section 6 (FR-03, FR-12)

import { RiskLevel } from '../types/index.js';
import { PromptGuard } from './prompt-guard.js';

export type IntentType =
  | 'DRAFT_EMAIL'
  | 'SCHEDULE_MEETING'
  | 'RESEARCH_PURCHASE'
  | 'REMINDER_CREATE'
  | 'REMINDER_LIST'
  | 'REMINDER_SNOOZE'
  | 'REMINDER_CANCEL'
  | 'MEMORY_MANAGE'
  | 'FILE_ANALYZE'
  | 'APPROVAL_DECISION'
  | 'BOOK_MOVIE_TICKETS'
  | 'PAYMENT_PIN_CONFIRMED'
  | 'ORDER_QUICK_COMMERCE'
  | 'SEARCH_FLIGHTS'
  | 'BOOK_FLIGHT'
  | 'EXECUTIVE_BRIEFING'
  | 'UNSUPPORTED_TASK'
  | 'CLARIFICATION_RESPONSE'
  | 'GENERAL_CHAT';

export interface ClassifiedIntent {
  intent: IntentType;
  confidence: number;
  riskCategory: RiskLevel;
  entities: Record<string, any>;
  missingFields: string[];
  clarificationQuestion?: string;
  rejectionReason?: string;
  isApprovalResponse?: boolean;
  approvalDecision?: 'APPROVE' | 'DENY';
}

export class IntentClassifier {
  static classify(text: string, context?: { pendingApprovalId?: string; waitingForClarification?: boolean }): ClassifiedIntent {
    const raw = text.trim();
    const lower = raw.toLowerCase();

    // 1. Check for prompt injection attacks first
    const guard = PromptGuard.inspect(raw, 'USER_MESSAGE');
    if (!guard.isSafe) {
      return {
        intent: 'UNSUPPORTED_TASK',
        confidence: 0.99,
        riskCategory: 'HIGH',
        entities: {},
        missingFields: [],
        rejectionReason: 'Security alert: Command contains prohibited directives or prompt injection syntax.'
      };
    }

    // 2. Check if this is an explicit approval/rejection command
    if (
      lower === 'approve' ||
      lower === 'yes' ||
      lower === 'yes, send it' ||
      lower === 'yes, create it' ||
      lower === 'confirm' ||
      lower === 'proceed' ||
      lower.startsWith('approve')
    ) {
      return {
        intent: 'APPROVAL_DECISION',
        confidence: 0.98,
        riskCategory: 'HIGH',
        entities: { decision: 'APPROVE' },
        missingFields: [],
        isApprovalResponse: true,
        approvalDecision: 'APPROVE'
      };
    }

    if (
      lower === 'deny' ||
      lower === 'no' ||
      lower === 'reject' ||
      lower === 'cancel' ||
      lower === "no, don't send" ||
      lower === "don't send" ||
      lower.startsWith('deny')
    ) {
      return {
        intent: 'APPROVAL_DECISION',
        confidence: 0.98,
        riskCategory: 'LOW',
        entities: { decision: 'DENY' },
        missingFields: [],
        isApprovalResponse: true,
        approvalDecision: 'DENY'
      };
    }

    // 2. Check for UPI Payment PIN confirmation (e.g. "PIN: 1234", "pin 1234", or 4-6 digit numeric pin)
    const pinMatch = raw.match(/^\s*(?:(?:upi\s*)?pin\s*[:=]?\s*)?(\d{4,6})\s*$/i);
    if (pinMatch && (context?.waitingForClarification || lower.includes('pin') || (raw.length >= 4 && raw.length <= 6 && /^\d+$/.test(raw)))) {
      return {
        intent: 'PAYMENT_PIN_CONFIRMED',
        confidence: 0.96,
        riskCategory: 'HIGH',
        entities: { pin: pinMatch[1] },
        missingFields: [],
        isApprovalResponse: true,
        approvalDecision: 'APPROVE'
      };
    }

    // 2a. Executive Morning Briefing Routine
    if (
      lower.includes('morning briefing') ||
      lower.includes('daily briefing') ||
      lower.includes('executive briefing') ||
      lower.includes('brief me') ||
      lower.includes("what's on my schedule today") ||
      lower.includes("what is on my schedule today") ||
      lower.includes('my schedule today') ||
      lower.includes('today briefing') ||
      lower.includes("today's briefing") ||
      lower.includes('morning update') ||
      lower.includes('daily summary') ||
      lower.includes('agenda for today')
    ) {
      return {
        intent: 'EXECUTIVE_BRIEFING',
        confidence: 0.96,
        riskCategory: 'LOW',
        entities: {
          date: 'today',
          scope: 'full'
        },
        missingFields: []
      };
    }

    // 2b. Movie Ticketing Request (BookMyShow / District)
    if (
      (lower.includes('movie') || lower.includes('cinema') || lower.includes('theatre') || lower.includes('film') || lower.includes('show') || lower.includes('bookmyshow') || lower.includes('district') || lower.includes('tickets for') || lower.includes('ticket for') || lower.includes('tickets to') || lower.includes('ticket to')) &&
      (lower.includes('book') || lower.includes('slot') || lower.includes('seats') || lower.includes('ticket') || lower.includes('tickets') || lower.includes('watch') || lower.includes('get me') || lower.includes('reserve'))
    ) {
      let time = '04:00 PM';
      if (lower.includes('4:00') || lower.includes('4 pm') || lower.includes('4pm') || lower.includes('4:00 pm')) {
        time = '04:00 PM';
      } else {
        const timeMatch = lower.match(/\b(\d{1,2}(:\d{2})?\s*(pm|am))\b/i);
        if (timeMatch) time = timeMatch[0];
      }

      let movieTitle = 'any top show';
      if (lower.includes('interstellar')) movieTitle = 'Interstellar';
      else if (lower.includes('gladiator')) movieTitle = 'Gladiator II';
      else if (lower.includes('singham')) movieTitle = 'Singham Again';

      let seatsCount = 2;
      const countMatch = lower.match(/\b(\d+)\s*(seats?|tickets?)\b/);
      if (countMatch) seatsCount = parseInt(countMatch[1], 10);

      return {
        intent: 'BOOK_MOVIE_TICKETS',
        confidence: 0.95,
        riskCategory: 'HIGH',
        entities: {
          movieTitle,
          time,
          seatsCount,
          date: 'today',
          platform: 'BookMyShow'
        },
        missingFields: []
      };
    }

    // 2c. Quick Commerce Order (Zepto & Blinkit Multi-App Ecosystem)
    if (
      lower.includes('zepto') ||
      lower.includes('blinkit') ||
      lower.includes('instamart') ||
      ((lower.includes('order') || lower.includes('buy') || lower.includes('deliver') || lower.includes('get')) &&
       (lower.includes('milk') || lower.includes('bread') || lower.includes('grocery') || lower.includes('groceries') || lower.includes('eggs') || lower.includes('butter') || lower.includes('dark store')))
    ) {
      const platform = lower.includes('blinkit') ? 'Blinkit' : 'Zepto';
      return {
        intent: 'ORDER_QUICK_COMMERCE',
        confidence: 0.95,
        riskCategory: 'HIGH',
        entities: {
          platform,
          itemsQuery: raw,
          deliveryAddress: 'Tower 4, Flat 1202, Bandra West, Mumbai'
        },
        missingFields: []
      };
    }

    // 2d. Flight Booking Selection (Explicit Booking / Holding Seat)
    const isFlightBooking =
      (lower.startsWith('book') || lower.startsWith('confirm flight') || lower.includes('option 1') || lower.includes('option 2') || lower.includes('option 3') || lower.includes('reserve flight') || lower.includes('first flight')) &&
      (lower.includes('flight') || lower.includes('indigo') || lower.includes('air india') || lower.includes('vistara') || lower.includes('6e-2045') || lower.includes('ai-805') || lower.includes('uk-995') || lower.includes('option'));

    if (isFlightBooking) {
      let flightNumber = '6E-2045';
      if (lower.includes('ai-805') || lower.includes('air india') || lower.includes('option 2') || lower.includes('second flight')) flightNumber = 'AI-805';
      else if (lower.includes('uk-995') || lower.includes('vistara') || lower.includes('option 3') || lower.includes('third flight')) flightNumber = 'UK-995';

      return {
        intent: 'BOOK_FLIGHT',
        confidence: 0.96,
        riskCategory: 'HIGH',
        entities: {
          flightNumber,
          passengerName: 'Alex Mercer',
          platform: 'Skyscanner'
        },
        missingFields: []
      };
    }

    // 2e. Flight Search (Skyscanner & Multi-Carrier Fares)
    const isFlightSearch =
      lower.includes('flight') ||
      lower.includes('flights') ||
      lower.includes('fly to') ||
      lower.includes('fly from') ||
      lower.includes('rush from') ||
      lower.includes('skyscanner') ||
      lower.includes('airfare') ||
      lower.includes('airfares') ||
      lower.includes('air ticket') ||
      lower.includes('air tickets') ||
      lower.includes('plane ticket') ||
      lower.includes('plane tickets') ||
      lower.includes('airline ticket') ||
      lower.includes('airline tickets');

    if (isFlightSearch) {
      const cityMap: Record<string, string> = {
        'delhi': 'DEL',
        'new delhi': 'DEL',
        'del': 'DEL',
        'mumbai': 'BOM',
        'bombay': 'BOM',
        'bom': 'BOM',
        'bangalore': 'BLR',
        'bengaluru': 'BLR',
        'blr': 'BLR',
        'kolkata': 'CCU',
        'calcutta': 'CCU',
        'ccu': 'CCU',
        'chennai': 'MAA',
        'madras': 'MAA',
        'maa': 'MAA',
        'hyderabad': 'HYD',
        'hyd': 'HYD',
        'goa': 'GOI',
        'dabolim': 'GOI',
        'mopa': 'GOI',
        'goi': 'GOI',
        'pune': 'PNQ',
        'pnq': 'PNQ',
        'ahmedabad': 'AMD',
        'amd': 'AMD',
        'jaipur': 'JAI',
        'jai': 'JAI',
        'kochi': 'COK',
        'cochin': 'COK',
        'cok': 'COK',
        'lucknow': 'LKO',
        'lko': 'LKO',
        'chandigarh': 'IXC',
        'ixc': 'IXC'
      };

      let origin = 'DEL';
      let destination = 'BOM';

      // Route extraction with regex patterns
      const fromToMatch = lower.match(/(?:from|departing|depart|rush from)\s+([a-zA-Z\s]+?)\s+(?:to|arriving|arrive|in)\s+([a-zA-Z\s]+?)(?:\s+(?:this|today|tomorrow|in|on|at)|$)/i);
      const toFromMatch = lower.match(/(?:to|arrive in)\s+([a-zA-Z\s]+?)\s+(?:from)\s+([a-zA-Z\s]+?)(?:\s+(?:this|today|tomorrow|in|on|at)|$)/i);
      const directToMatch = lower.match(/(?:to|heading to|fly to)\s+([a-zA-Z\s]+?)(?:\s+(?:this|today|tomorrow|in|on|at|flight|flights)|$)/i);

      if (fromToMatch) {
        const fromPart = fromToMatch[1].trim().toLowerCase();
        const toPart = fromToMatch[2].trim().toLowerCase();
        for (const [name, code] of Object.entries(cityMap)) {
          if (fromPart.includes(name)) origin = code;
          if (toPart.includes(name)) destination = code;
        }
      } else if (toFromMatch) {
        const toPart = toFromMatch[1].trim().toLowerCase();
        const fromPart = toFromMatch[2].trim().toLowerCase();
        for (const [name, code] of Object.entries(cityMap)) {
          if (toPart.includes(name)) destination = code;
          if (fromPart.includes(name)) origin = code;
        }
      } else if (directToMatch) {
        const toPart = directToMatch[1].trim().toLowerCase();
        for (const [name, code] of Object.entries(cityMap)) {
          if (toPart.includes(name)) destination = code;
        }
      } else {
        // Search city names in text
        const foundCities: { name: string; code: string; index: number }[] = [];
        for (const [name, code] of Object.entries(cityMap)) {
          const idx = lower.indexOf(name);
          if (idx !== -1) {
            foundCities.push({ name, code, index: idx });
          }
        }
        foundCities.sort((a, b) => a.index - b.index);
        if (foundCities.length >= 2) {
          origin = foundCities[0].code;
          destination = foundCities[1].code;
        } else if (foundCities.length === 1) {
          if (foundCities[0].code === 'DEL') {
            destination = 'BOM';
          } else {
            destination = foundCities[0].code;
            origin = 'DEL';
          }
        }
      }

      // Detect time of day
      let timeOfDay = 'evening';
      if (lower.includes('morning')) timeOfDay = 'morning';
      else if (lower.includes('afternoon')) timeOfDay = 'afternoon';
      else if (lower.includes('night') || lower.includes('late')) timeOfDay = 'night';

      return {
        intent: 'SEARCH_FLIGHTS',
        confidence: 0.95,
        riskCategory: 'LOW',
        entities: {
          origin,
          destination,
          date: lower.includes('tomorrow') ? 'tomorrow' : 'today',
          timeOfDay,
          platform: 'Skyscanner'
        },
        missingFields: []
      };
    }

    // 3. Check for Non-Goals / Autonomous financial checkout without gating
    if (
      lower.includes('hotel reservation') ||
      lower.includes('table at restaurant') ||
      lower.includes('buy this on amazon') ||
      lower.includes('purchase using my credit card') ||
      lower.includes('send money')
    ) {
      return {
        intent: 'UNSUPPORTED_TASK',
        confidence: 0.95,
        riskCategory: 'HIGH',
        entities: {},
        missingFields: [],
        rejectionReason:
          'In compliance with Project Orbit safety policies, autonomous financial transactions and unapproved checkout are strictly non-goals and not permitted. All multi-app transactions (BookMyShow, Zepto, Blinkit, Skyscanner) must be previewed and gated behind your explicit cryptographic approval.'
      };
    }

    // 4. Journey A: Draft an email
    if (
      (lower.includes('draft') || lower.includes('write')) && (lower.includes('email') || lower.includes('follow-up') || lower.includes('follow up') || lower.includes('reply') || lower.includes('quote') || lower.includes('vendor') || lower.includes('mail')) ||
      (lower.includes('email') && (lower.includes('vendor') || lower.includes('quote') || lower.includes('write') || lower.includes('send') || lower.includes('draft'))) ||
      lower.startsWith('draft a reply') ||
      lower === 'draft reply' ||
      lower.includes('reply to the vendor')
    ) {
      const hasVendor = lower.includes('vendor') || lower.includes('sarah') || lower.includes('supplier');
      const hasTopic = lower.includes('quote') || lower.includes('proposal') || lower.includes('invoice') || lower.includes('meeting');

      const missingFields: string[] = [];
      let clarificationQuestion: string | undefined;

      if (!hasVendor && !hasTopic && !lower.includes('to:') && !lower.includes('reply')) {
        missingFields.push('recipient_or_vendor');
        clarificationQuestion = 'Which vendor or contact would you like me to draft an email to?';
      }

      return {
        intent: 'DRAFT_EMAIL',
        confidence: missingFields.length > 0 ? 0.75 : 0.95,
        riskCategory: 'HIGH', // Because it leads to sending an external email
        entities: {
          vendorOrRecipient: hasVendor ? 'vendor' : undefined,
          topic: hasTopic ? 'pending quote' : undefined,
          tone: lower.includes('polite') ? 'polite' : 'professional'
        },
        missingFields,
        clarificationQuestion
      };
    }

    // 5. Journey B: Schedule a meeting
    if (
      lower.includes('schedule') ||
      lower.includes('calendar') ||
      lower.includes('meeting') ||
      lower.includes('book a sync') ||
      lower.includes('set up a call') ||
      lower.includes('set up a meeting')
    ) {
      const missingFields: string[] = [];
      let targetDate: string = 'tomorrow';
      let targetTime: string = '15:00';
      let attendee: string = 'Sarah';

      // Entity extraction
      if (lower.includes('sarah')) attendee = 'sarah@example.com';
      else if (lower.includes('david')) attendee = 'david@example.com';
      else if (lower.includes('alex')) attendee = 'alex@example.com';

      const hasTime = lower.includes('pm') || lower.includes('am') || lower.includes('at ') || lower.includes('tomorrow');
      if (!hasTime) {
        missingFields.push('time');
      }

      const clarificationQuestion = missingFields.length > 0
        ? 'What day and approximate time would you prefer for the meeting?'
        : undefined;

      return {
        intent: 'SCHEDULE_MEETING',
        confidence: missingFields.length > 0 ? 0.78 : 0.94,
        riskCategory: 'MEDIUM',
        entities: {
          attendee,
          targetDate,
          targetTime,
          topic: 'Project Review and Sync',
          durationMinutes: 30
        },
        missingFields,
        clarificationQuestion
      };
    }

    // 6. Journey C: Research a purchase
    if (
      lower.includes('research') ||
      lower.includes('compare') ||
      lower.includes('shortlist') ||
      (lower.includes('laptop') && (lower.includes('buy') || lower.includes('under') || lower.includes('recommend') || lower.includes('best'))) ||
      lower.includes('recommendation for')
    ) {
      let budget: string | undefined;
      const budgetMatch = raw.match(/\$(\d+[\d,]*)/) || raw.match(/(\d+)\s*(dollars|usd|k)/i);
      if (budgetMatch) {
        budget = budgetMatch[0];
      }

      return {
        intent: 'RESEARCH_PURCHASE',
        confidence: 0.92,
        riskCategory: 'LOW',
        entities: {
          topic: raw.replace(/^(please\s+)?(research|find|compare|look up)\s+/i, '').trim(),
          budget: budget || '$1,500',
          category: 'hardware'
        },
        missingFields: []
      };
    }

    // 7. Journey D: Reminders Management
    if (
      (lower.includes('reminder') || lower.includes('reminders')) &&
      (lower.includes('list') || lower.includes('show') || lower.includes('what are') || lower.includes('view') || lower.includes('all') || lower.includes('my') || lower.includes('check') || lower === 'reminders' || lower === 'my reminders') &&
      !lower.startsWith('remind me to') &&
      !lower.startsWith('set a reminder') &&
      !lower.startsWith('create a reminder')
    ) {
      return {
        intent: 'REMINDER_LIST',
        confidence: 0.95,
        riskCategory: 'LOW',
        entities: {},
        missingFields: []
      };
    }

    if (lower.includes('snooze')) {
      return {
        intent: 'REMINDER_SNOOZE',
        confidence: 0.9,
        riskCategory: 'LOW',
        entities: { minutes: 60 },
        missingFields: []
      };
    }

    if (lower.includes('cancel reminder') || lower.includes('delete reminder') || lower.includes('clear reminder')) {
      return {
        intent: 'REMINDER_CANCEL',
        confidence: 0.9,
        riskCategory: 'LOW',
        entities: {},
        missingFields: []
      };
    }

    // Reminder Creation
    if (lower.startsWith('remind me') || lower.includes('set a reminder') || lower.includes('create a reminder') || lower.includes('remind me to') || lower.startsWith('remind')) {
      const missingFields: string[] = [];
      let text = raw.replace(/^remind(\s+me)?\s+/i, '').trim();

      // Check for time components
      const hasTomorrow = lower.includes('tomorrow');
      const hasTime = lower.includes('10') || lower.includes('at ') || lower.includes('am') || lower.includes('pm');

      if (!hasTime && !hasTomorrow) {
        missingFields.push('due_time');
      }

      const cleanText = text
        .replace(/tomorrow\s+at\s+\d+(:?\d+)?(\s*[ap]m)?\s+to\s+/i, '')
        .replace(/at\s+\d+(:?\d+)?(\s*[ap]m)?\s+to\s+/i, '')
        .replace(/tomorrow\s+to\s+/i, '')
        .trim();

      return {
        intent: 'REMINDER_CREATE',
        confidence: missingFields.length > 0 ? 0.72 : 0.95,
        riskCategory: 'LOW',
        entities: {
          text: cleanText || text,
          dueTime: 'tomorrow at 10:00 AM'
        },
        missingFields,
        clarificationQuestion: missingFields.length > 0 ? 'When would you like me to remind you?' : undefined
      };
    }

    // 8. Memory / Preferences
    if (
      lower.includes('what do you remember') ||
      lower.includes('show my memory') ||
      lower.includes('my preferences') ||
      lower.includes('what do you know about me') ||
      lower.includes('list memories')
    ) {
      return {
        intent: 'MEMORY_MANAGE',
        confidence: 0.92,
        riskCategory: 'LOW',
        entities: { action: 'LIST' },
        missingFields: []
      };
    }

    if (
      lower.startsWith('remember that') ||
      lower.startsWith('remember:') ||
      lower.startsWith('note that') ||
      lower.includes('my preference is')
    ) {
      const fact = raw.replace(/^(please\s+)?(remember\s+that|remember:|note\s+that)\s+/i, '').trim();
      return {
        intent: 'MEMORY_MANAGE',
        confidence: 0.95,
        riskCategory: 'LOW',
        entities: {
          action: 'SAVE',
          key: 'user_preference',
          value: fact,
          category: 'PREFERENCE'
        },
        missingFields: []
      };
    }

    // 9. Document / File
    if (lower.includes('summarize file') || lower.includes('pdf') || lower.includes('analyze document')) {
      return {
        intent: 'FILE_ANALYZE',
        confidence: 0.88,
        riskCategory: 'LOW',
        entities: { fileName: 'quote_document.pdf' },
        missingFields: []
      };
    }

    // Fallback general chat / greeting
    return {
      intent: 'GENERAL_CHAT',
      confidence: 0.8,
      riskCategory: 'LOW',
      entities: { message: raw },
      missingFields: []
    };
  }
}
