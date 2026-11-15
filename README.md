# Project Orbit — WhatsApp-First Personal AI Agent
*Instinct-inspired MVP definition • Technical architecture • Production-ready implementation*

---

## 🌟 Overview

**Project Orbit** is an event-driven, messaging-first personal AI assistant built according to the **Product Requirements Document (PRD v1.0, 15 Nov 2026)**. It turns natural language messages sent over WhatsApp into completed, trackable digital tasks with explicit user control, immutable cryptographic approvals, and zero autonomous spend.

---

## 🚀 Core MVP Capabilities & Journeys

| Journey / Feature | PRD Spec | Description & Implementation | Status |
|---|---|---|---|
| **Journey A: Email Follow-Up** | PRD Section 4 & 5 | Searches authorized mailbox for quotes/threads, summarizes context, drafts polite reply, halts at approval, sends with verified provider message ID. | ✅ Complete & Verified |
| **Journey B: Calendar Scheduling** | PRD Section 4 & 5 | Checks availability, proposes slot, rechecks conflicts prior to booking, creates confirmed Google Calendar event. | ✅ Complete & Verified |
| **Journey C: Web Research** | PRD Section 4 & 5 | Evaluates hardware/options from public web, provides prices, links, caveats, and **enforces strict refusal of autonomous checkout**. | ✅ Complete & Verified |
| **Journey D: Reminders Lifecycle** | PRD Section 4 & 5 | Creates time-aware reminders with timezone conversion, lists in chat, delivers notifications, supports snooze (+15m, +1h) & cancel. | ✅ Complete & Verified |
| **Approval Cryptographic Ledger** | PRD Section 6 FR-06 & Section 7 | SHA-256 canonical payload hash, one-time nonce, 15-minute expiry, tamper detection, and replay attack immunity. | ✅ Complete & Verified |
| **Security & Prompt Injection Guard** | PRD Section 7 & 14 | Treats emails, web pages, and user messages as untrusted content; blocks prompt-injection overrides and exfiltration attempts. | ✅ Complete & Verified |
| **WhatsApp Channel Adapter** | PRD Section 6 FR-01, FR-07 & Section 8 | Webhook verification handshake, HMAC-SHA256 signature checking, duplicate webhook idempotency, decoupled swappable design. | ✅ Complete & Verified |
| **Web Console & WhatsApp Simulator** | PRD Section 2, 8 & 16 | Authentically styled WhatsApp simulator with one-click interactive approval buttons, live State Machine flow, integrations hub, memory & audit trail. | ✅ Complete & Verified |
| **Automated PRD Test Runner** | PRD Section 13 | Single-click execution of all 8 core acceptance test scenarios with detailed assertion logs and sub-second execution. | ✅ 8/8 Tests Passing (100%) |

---

## 🏗️ Technical Architecture

```
                  ┌────────────────────────────────────────┐
                  │        Incoming WhatsApp / WebChat     │
                  └───────────────────┬────────────────────┘
                                      │
                         [Webhook Adapter & Idempotency]
                                      │
                         [Prompt Injection & Safety Guard]
                                      │
                        [Intent & Task Understanding]
                                      │
                                      ▼
                      ┌────────────────────────────────┐
                      │    Task State Machine Engine   │
                      │ ────────────────────────────── │
                      │ RECEIVED ➔ UNDERSTANDING       │
                      │ ➔ PLANNED ➔ AWAITING_APPROVAL  │
                      │ ➔ RUNNING ➔ COMPLETED (Verified│
                      └───────────────┬────────────────┘
                                      │
            ┌─────────────────────────┴─────────────────────────┐
            ▼                                                   ▼
  [Approval Gateway]                                  [Typed Tool Execution]
  • Canonical SHA-256 Hash                            • Google Workspace (Gmail, Calendar)
  • One-Time Nonce (Replay Proof)                     • Web Research Engine
  • 15-Minute Expiry                                  • Reminders Scheduler (Quiet Hours)
  • Tamper Detection                                  • User Memory Store (Opt-in)
            │                                                   │
            └─────────────────────────┬─────────────────────────┘
                                      ▼
                       [Provider-Side Verification]
                       (Never claim success without ID)
                                      ▼
                     [Append-Only Tamper-Evident Audit]
```

---

## 🏃 Quickstart & Running Locally

### 1. Requirements
- Node.js v18+ (Tested on Node.js v24)
- npm v10+

### 2. Start the Unified Server (Backend + Web Console)
```bash
# From workspace root:
npm start
```
The server will start at:
- **Web Console & Simulator**: [http://localhost:3001](http://localhost:3001)
- **WhatsApp Webhook**: `http://localhost:3001/api/webhook/whatsapp`
- **Acceptance Test Runner API**: `http://localhost:3001/api/test-suite/run`

### 3. Run Automated Acceptance Tests (Section 13)
```bash
# In PowerShell:
Invoke-RestMethod -Uri http://localhost:3001/api/test-suite/run -Method Post | ConvertTo-Json -Depth 5
```
Or open [http://localhost:3001](http://localhost:3001) in your browser and click **Acceptance Tests ➔ Run All 8 Acceptance Scenarios**.

---

## 📁 Repository Structure

```
Instinct Ai/
├── package.json               # Root scripts
├── server/
│   ├── src/
│   │   ├── index.ts           # Server entry point & static frontend host
│   │   ├── types/index.ts     # PRD Domain types & schemas
│   │   ├── db/
│   │   │   ├── store.ts       # Atomic persistent JSON/memory store
│   │   │   └── seed.ts        # Pilot user, integrations & demo preferences
│   │   ├── orchestration/
│   │   │   ├── state-machine.ts    # Task lifecycle & state transition engine
│   │   │   ├── intent-classifier.ts # Intent understanding & clarification logic
│   │   │   └── prompt-guard.ts     # Untrusted content & prompt injection defense
│   │   ├── approvals/
│   │   │   └── approval-service.ts # Cryptographic hash binding & replay protection
│   │   ├── tools/
│   │   │   ├── registry.ts    # Typed tool registry
│   │   │   ├── gmail.ts       # Gmail search, summarize, draft, and approved send
│   │   │   ├── calendar.ts    # Calendar availability & conflict-checked booking
│   │   │   ├── research.ts    # Web comparison & strict purchase refusal
│   │   │   ├── reminders.ts   # Reminders CRUD
│   │   │   ├── memory.ts      # User preferences & GDPR inspection
│   │   │   └── document.ts    # PDF / file understanding
│   │   ├── channels/
│   │   │   └── whatsapp-adapter.ts # Meta WhatsApp Cloud API adapter & verification
│   │   ├── jobs/
│   │   │   └── reminder-scheduler.ts # Background notification worker (quiet hours)
│   │   └── routes/
│   │       ├── api.routes.ts        # REST endpoints
│   │       ├── webhook.routes.ts    # WhatsApp Webhook handlers
│   │       └── test-suite.routes.ts # Section 13 Acceptance test runner
│   └── data/
│       └── orbit_db.json      # Persistent state database
└── client/
    ├── src/
    │   ├── App.tsx            # Main layout and tab state
    │   ├── components/
    │   │   ├── Header.tsx           # Pilot status, pause switch, export
    │   │   ├── WhatsAppSimulator.tsx # Authentic WhatsApp mobile simulator
    │   │   ├── TaskTracker.tsx      # State Machine flow & tool execution inspector
    │   │   ├── ApprovalsLedger.tsx  # Cryptographic hash, nonce, tamper testing
    │   │   ├── IntegrationsHub.tsx  # Google Workspace & WhatsApp connection
    │   │   ├── RemindersHub.tsx     # Scheduled reminders & snooze controls
    │   │   ├── MemoryPrivacy.tsx    # User facts & right-to-be-forgotten purge
    │   │   ├── AuditTrail.tsx       # Append-only audit log
    │   │   └── TestSuite.tsx        # Section 13 automated test suite runner
    └── dist/                  # Built single-page application bundle
```
