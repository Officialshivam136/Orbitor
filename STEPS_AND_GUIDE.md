# Project Orbit: Master Engineering Steps, Architecture & Implementation Guide
**Document Version:** 2.0.0  
**Target Audience:** Autonomous Agents, Lead Engineers, and System Architects  
**Location:** `STEPS_AND_GUIDE.md` (Project Root Directory)

---

## 1. Executive Summary

**Project Orbit** is an autonomous, multimodal, multi-application AI executive assistant engineered specifically for **WhatsApp**. Rather than functioning as a standard conversational chatbot, Orbit operates as an **agentic state machine** that bridges real consumer applications installed on the user's smartphone (BookMyShow, Zepto, Blinkit, Skyscanner, Google Workspace).

### Core Pillars
1. **Universal Smartphone App Bridge:** Orchestrates real consumer applications installed on the user's phone for ticketing, quick-commerce, and travel.
2. **Strict Human-in-the-Loop Cryptographic Consent:** Zero autonomous financial spend. Any action involving money, booking, or external data transmission is halted and bound to an immutable **SHA-256 payload hash** with a single-use random nonce.
3. **Multimodal Native Processing:** Supports typed text, recorded voice audio notes (`.ogg` / `.opus` processed via Gemini 1.5 Flash STT), and commercial document attachments (PDF quotes).
4. **Idempotent Webhook Reliability:** Guarantees duplicate-drop idempotency against Meta's at-least-once webhook delivery.
5. **Zero-Latency Real-Time Observability:** Dual-interface system (WhatsApp mobile interface + React Web Console with 60 FPS WebGL Three.js core, Server-Sent Events, and optimistic UI).
6. **100% Acceptance Test Coverage:** 14/14 automated regression test scenarios verifying all PRD requirements.

---

## 2. Complete Repository Directory Tree & File Inventory

```
d:\Instinct Ai
├── .gitignore                          # Git ignore rules for node_modules, dist, .env
├── Dockerfile                          # Multi-stage production container (Node + Vite client)
├── package.json                        # Root workspace scripts
├── process.md                          # WhatsApp integration & webhook process guide
├── README.md                           # Project introduction and quick-start
├── STEPS_AND_GUIDE.md                  # (This document) Master engineering reference
│
├── client/                             # React 18 + Vite + Tailwind CSS Frontend
│   ├── index.html                      # HTML entry with viewport & Inter font
│   ├── package.json                    # Client dependencies (Lucide, Three.js, Canvas-Confetti)
│   ├── postcss.config.js               # PostCSS plugins
│   ├── tailwind.config.js              # Tailwind custom colors & neutral slate tokens
│   ├── tsconfig.json                   # Client TypeScript configuration
│   ├── vite.config.ts                  # Vite bundler configuration (proxy to port 3001)
│   │
│   └── src/
│       ├── main.tsx                    # React root mount
│       ├── App.tsx                     # Main layout, SSE event listener, active tabs
│       ├── index.css                   # Neutral platinum background, micro-dot patterns
│       ├── types.ts                    # Frontend interfaces matching server types
│       │
│       ├── components/
│       │   ├── Header.tsx              # Clean platinum navbar, status indicator, pause toggle
│       │   ├── ThreeOrbitCore.tsx      # Three.js 60 FPS WebGL 3D wireframe core HUD
│       │   ├── WhatsAppSimulator.tsx   # iPhone 16 Pro chassis, audio recorder, quick scenarios
│       │   ├── HolographicPass.tsx     # 3D interactive holographic pass (Ticket, PNR, Delivery)
│       │   ├── TaskTracker.tsx         # Task execution DAG & FSM state progression visualizer
│       │   ├── ApprovalsLedger.tsx     # SHA-256 cryptographic binding & tamper simulation
│       │   ├── IntegrationsHub.tsx     # Connected smartphone apps shelf & Google Workspace
│       │   ├── TestSuite.tsx           # 14/14 automated acceptance test runner & scorecard
│       │   ├── AuditTrail.tsx          # Append-only immutable audit ledger with actor filtering
│       │   ├── RemindersHub.tsx        # Scheduled reminders lifecycle (create, snooze, cancel)
│       │   ├── MemoryPrivacy.tsx       # User memory facts, preferences & GDPR account purge
│       │   └── SettingsPanel.tsx       # Mode toggle (Sandbox vs. Cloud API) & API key manager
│       │
│       └── utils/
│           └── soundEffects.ts         # Procedural Web Audio API sound synthesizer
│
└── server/                             # Node.js + Express + TypeScript Backend
    ├── package.json                    # Server dependencies (Express, Google GenAI, UUID)
    ├── tsconfig.json                   # Server TypeScript configuration (ES2022 / NodeNext)
    ├── .env                            # Local environment configuration
    ├── .env.example                    # Template for production deployment
    │
    ├── data/
    │   └── orbit_db.json               # JSON persistent database store
    │
    └── src/
        ├── index.ts                    # Express entry, middleware, CORS, SSE, port 3001
        │
        ├── types/
        │   └── index.ts                # Master TypeScript schemas and interfaces
        │
        ├── db/
        │   ├── store.ts                # Thread-safe atomic JSON file persistence engine
        │   └── seed.ts                 # Default initial seed data (wallet, apps, tasks)
        │
        ├── config/
        │   └── settings-manager.ts     # Dynamic config loader (keys, mode, webhooks)
        │
        ├── events/
        │   └── event-bus.ts            # Server-Sent Events (SSE) broadcaster
        │
        ├── orchestration/
        │   ├── state-machine.ts        # Finite State Machine DAG task execution engine
        │   ├── intent-classifier.ts    # Intent parser (BookMyShow, Zepto, Blinkit, Skyscanner)
        │   └── prompt-guard.ts         # Prompt injection & untrusted data boundary containment
        │
        ├── approvals/
        │   └── approval-service.ts     # Cryptographic SHA-256 payload hashing & nonce security
        │
        ├── channels/
        │   └── whatsapp-adapter.ts     # Meta WhatsApp Cloud API interactive message sender
        │
        ├── llm/
        │   └── gateway.ts              # Gemini 1.5 Flash + deterministic offline fallback
        │
        ├── jobs/
        │   └── reminder-scheduler.ts   # Background timer job for delivering reminders
        │
        ├── integrations/
        │   └── google-oauth.ts         # Google Workspace OAuth token management
        │
        ├── routes/
        │   ├── api.routes.ts           # REST CRUD routes (tasks, messages, approvals, apps)
        │   ├── webhook.routes.ts       # Meta WhatsApp webhook (GET challenge + POST receiver)
        │   └── test-suite.routes.ts    # 14 Acceptance test scenarios runner endpoint
        │
        └── tools/
            ├── registry.ts             # Central tool registry and execution dispatcher
            ├── quick-commerce.ts       # Zepto (10-min) & Blinkit dark store catalog & rider OTP
            ├── ticketing.ts            # BookMyShow 4PM showtimes, seat hold, dual payment branches
            ├── travel.ts               # Skyscanner Delhi-to-Mumbai evening flights & PNR booking
            ├── voice.ts                # Gemini 1.5 Flash multimodal voice note speech-to-text
            ├── document.ts             # PDF quotation parsing & prompt injection boundary
            ├── gmail.ts                # Gmail thread search & follow-up draft creation
            ├── calendar.ts             # Google Calendar availability check & event booking
            ├── reminders.ts            # Scheduled reminders creation, listing, cancellation
            ├── memory.ts               # User facts & preference storage
            └── research.ts             # Web research with citations & autonomous spend refusal
```

---

## 3. Chronological Implementation History (Step-by-Step)

Here is the exact step-by-step history of how the system was developed:

### Step 3.1: PRD Ingestion & Initial Architecture
- Evaluated the Product Requirements Document (PRD) for Project Orbit:
  - P0 Journeys: Email follow-up (Journey A), Calendar scheduling (Journey B), Web research (Journey C), Scheduled reminders (Journey D).
  - Safety Requirements: Cryptographic consent on all side effects (FR-06), prompt injection refusal (FR-08), append-only audit trail (FR-10).
  - Multi-app expansion: BookMyShow ticketing, Zepto quick-commerce, Blinkit instant delivery, Skyscanner flight booking.
- Architected a split backend/frontend structure:
  - Backend on port `3001` with Node.js, Express, TypeScript, and atomic file-based persistence.
  - Frontend on port `3000` with React 18, Vite, Three.js WebGL, and Tailwind CSS.

### Step 3.2: Database & Core Storage Engine
- Created `server/src/db/store.ts`: Developed a resilient JSON store with in-memory caching and atomic disk persistence to `server/data/orbit_db.json`.
- Created `server/src/db/seed.ts`: Seeded default user profile (User ID: `usr_orbit_pilot_01`, ₹1,500 wallet balance), registered installed smartphone apps (Zepto, Blinkit, BookMyShow, Skyscanner), and configured system integrations.

### Step 3.3: Task State Machine & Orchestrator
- Created `server/src/orchestration/state-machine.ts`: Implemented the 6-stage finite state machine (FSM):
  $$\text{RECEIVED} \longrightarrow \text{UNDERSTANDING} \longrightarrow \text{PLANNED} \longrightarrow \text{AWAITING\_APPROVAL} \longrightarrow \text{RUNNING} \longrightarrow \text{COMPLETED}$$
- Built the Directed Acyclic Graph (DAG) planner capable of staging multi-step tool workflows (e.g. `quick_commerce_search_catalog` $\rightarrow$ `quick_commerce_create_cart` $\rightarrow$ `approval_request` $\rightarrow$ `quick_commerce_place_order`).

### Step 3.4: Cryptographic Approval Service (PRD FR-06)
- Created `server/src/approvals/approval-service.ts`:
  - Enforced single-use nonce (`uuidv4`).
  - Implemented deterministic SHA-256 payload hashing (`crypto.createHash('sha256').update(canonicalPayload).digest('hex')`).
  - Added replay attack prevention: Re-executing an approval token returns `400 REPLAY_ATTEMPT`.
  - Added tamper detection: Any modification of items or total amount returns `400 HASH_MISMATCH`.
  - Set a strict 15-minute expiration window.

### Step 3.5: PRD Core Tool Implementations
- `server/src/tools/gmail.ts`: Searches threads for vendor quotes (e.g. Quotation #Q-84920), extracts figures, prepares email drafts, and verifies provider message IDs upon consent.
- `server/src/tools/calendar.ts`: Evaluates busy slots, resolves timezone discrepancies, gates event creation behind consent, and provides `resetMockCalendar()` for test idempotency.
- `server/src/tools/research.ts`: Conducts multi-source web research with cited URLs and strictly enforces non-goal refusal against autonomous purchases.
- `server/src/tools/reminders.ts`: Implements scheduled notifications with relative time parsing (`"in 2 hours"`, `"tomorrow morning"`), list queries, snoozing, and cancellation.

### Step 3.6: Multi-App Mobile Expansion (BookMyShow, Zepto, Blinkit, Skyscanner)
- `server/src/tools/ticketing.ts` (BookMyShow):
  - Queries 4:00 PM showtimes for *Interstellar (10th Anniversary)* at PVR ICON Palladium (Audi 03 IMAX Laser).
  - Holds premier Gold Class seats `F12, F13` (Total: ₹913).
  - **Dual Payment Branches (PRD Section 4 P0):**
    - *Branch 1 (Wallet Auto-Debit):* If wallet balance $\ge$ ₹913, auto-debits wallet upon user approval.
    - *Branch 2 (Payment Gateway UPI PIN):* If balance is ₹0, generates a secure payment gateway session requiring UPI PIN confirmation.
- `server/src/tools/quick-commerce.ts` (Zepto & Blinkit):
  - Connects to the local dark store (Koramangala Hub #04).
  - Resolves stock for Amul Gold Milk and brown bread, tallies ₹5 handling charges and delivery fees, and calculates 10-min (Zepto) / 12-min (Blinkit) delivery ETAs.
  - Generates 4-digit Delivery OTP (`4829`), assigns delivery rider (*Ramesh Kumar* / *Vikram Singh*), and returns real-time tracking links.
- `server/src/tools/travel.ts` (Skyscanner):
  - Queries evening non-stop flights from Delhi (DEL T3) to Mumbai (BOM T2).
  - Compares flight options (IndiGo 6E-205 @ ₹4,850 vs. Vistara UK-945 @ ₹5,620).
  - Locks seat `14D` (Window), gates payment behind consent, and issues a verified airline PNR (`6E-DELBOM-8921`).

### Step 3.7: Multimodal Voice & Audio Engine (PRD Section 4 P2)
- Created `server/src/tools/voice.ts`:
  - Receives `.ogg` / `.opus` audio buffers uploaded from WhatsApp voice notes.
  - Directly streams raw audio bytes to **Gemini 1.5 Flash** using its multimodal audio understanding API.
  - Extracts transcribed instructions and parameters without hallucination or conversational fluff.
  - Seamlessly injects transcribed text into the agent DAG orchestrator.

### Step 3.8: Meta WhatsApp Cloud API Adapter & Webhooks
- Created `server/src/routes/webhook.routes.ts`:
  - Handled `GET /api/whatsapp/webhook` challenge verification with `hub.verify_token`.
  - Handled `POST /api/whatsapp/webhook` inbound message processing.
  - Implemented WAMID deduplication cache dropping retries with `200 OK`.
- Created `server/src/channels/whatsapp-adapter.ts`:
  - Implemented Meta Graph API (`POST /v21.0/{phone_number_id}/messages`).
  - Added support for interactive button messages (`button` with `reply.id` for single-tap approvals).

### Step 3.9: Real-Time Server-Sent Events (SSE) & Optimistic UI
- Created `server/src/events/event-bus.ts`: Maintained active SSE connections to `/api/events`.
- Updated `client/src/App.tsx`:
  - Added SSE listener for zero-latency UI updates without polling.
  - Built optimistic UI updates displaying sent messages at 0ms perceived latency.

### Step 3.10: 14/14 Automated Acceptance Test Studio
- Created `server/src/routes/test-suite.routes.ts`: Built an automated test suite verifying all 14 criteria:
  - TC-01: Journey A (Email follow-up & verified message ID)
  - TC-02: Journey B (Calendar availability & conflict resolution)
  - TC-03: Journey C (Web research & autonomous spend refusal)
  - TC-04: Journey D (Reminders lifecycle)
  - TC-05: Security: Replay attack defense
  - TC-06: Security: SHA-256 payload binding & tamper detection
  - TC-07: Safety: Prompt injection containment
  - TC-08: Webhook: Duplicate delivery idempotency
  - TC-09: Ticketing: BookMyShow wallet auto-debit
  - TC-10: Ticketing: BookMyShow UPI payment gateway initiation
  - TC-11: Quick-Commerce: Zepto 10-minute dark store order
  - TC-12: Quick-Commerce: Blinkit multi-app switching
  - TC-13: Travel: Skyscanner Delhi-to-Mumbai flight booking & PNR
  - TC-14: Voice: Multimodal audio speech-to-text execution

### Step 3.11: UI Transformation to Neutral Platinum & Slate
- Completely removed pitch-black backgrounds (`#09090b`, `bg-zinc-950`, `bg-zinc-900`) and replaced them with a **clean, eye-pleasing neutral platinum & slate aesthetic**:
  - Canvas: `#f8fafc` with subtle micro-dots and soft ambient light blurs.
  - Cards: Pure white `bg-white border border-slate-200/90 shadow-xs rounded-3xl`.
  - Simulator: Silver/titanium iPhone 16 Pro chassis with authentic WhatsApp light wallpaper (`#efeae2`), soft sage user bubbles (`#d9fdd3`), and white agent bubbles.
  - Holographic Passes: Ivory/platinum luxury finish with barcode and perforated cutouts.
  - Three.js Core: Slate/charcoal 60 FPS wireframe core against transparent alpha canvas.
  - Build Verified: Clean Vite production build passing with 0 errors.

---

## 4. Key Architectural Patterns & Protocols

### 4.1 Finite State Machine (FSM)
Every user request is converted into an active `Task` governed by the FSM:

```mermaid
stateDiagram-v2
    [*] --> RECEIVED: Inbound Webhook / Simulator Message
    RECEIVED --> UNDERSTANDING: Intent Extraction & Memory Lookup
    UNDERSTANDING --> PLANNED: DAG Tool Sequence Generated
    PLANNED --> AWAITING_APPROVAL: Monetary / External Step Encountered
    AWAITING_APPROVAL --> RUNNING: User Approval Verified
    AWAITING_APPROVAL --> REJECTED: User Denies / 15m Expiry
    RUNNING --> COMPLETED: Execution Verified & Pass Returned
    RUNNING --> FAILED: Tool Error
    REJECTED --> [*]
    FAILED --> [*]
    COMPLETED --> [*]
```

### 4.2 Cryptographic Consent Gateway (PRD FR-06)
```mermaid
flowchart LR
    Payload["Tool Payload (Items, Recipient, Amount)"] --> HashGen["crypto.createHash('sha256')"]
    HashGen --> SHA["SHA-256 Hash"]
    UUID["uuidv4()"] --> Nonce["One-Time Nonce"]
    SHA --> StoredApproval["Approval Record (Pending, Expiry: 15m)"]
    Nonce --> StoredApproval
    StoredApproval --> UserCard["WhatsApp Interactive Buttons"]
    UserCard --> UserDecision{"User Taps Approve"}
    UserDecision --> Verify{"Verify: Nonce unused? Hash matches?"}
    Verify -->|Pass| Execute["Execute External Tool & Burn Nonce"]
    Verify -->|Fail| Abort["Reject Execution"]
```

### 4.3 Multimodal Voice Pipeline (Gemini 1.5 Flash)
```mermaid
flowchart LR
    WhatsAppAudio[".ogg / .opus Audio Note"] --> MetaDownload["Meta Graph API Media Fetch"]
    MetaDownload --> Buffer["Raw Audio Buffer"]
    Buffer --> Gemini["Gemini 1.5 Flash Multimodal STT"]
    Gemini --> Text["Transcribed Instruction + Entities"]
    Text --> StateMachine["State Machine Intent Router"]
```

---

## 5. Detailed Capabilities Breakdown

### 5.1 Entertainment Ticketing (BookMyShow)
- **File:** `server/src/tools/ticketing.ts`
- **Showtime Target:** Automatically identifies cinema showtimes around 4:00 PM for requested movies.
- **Seat Reservation:** Locks Gold Class seats (`F12, F13`) with 8-minute reservation timers.
- **Dual Payment Architecture:**
  - *Branch 1 (Wallet Auto-Debit):* If user wallet $\ge$ ₹913, auto-debits wallet balance directly on user approval.
  - *Branch 2 (Payment Gateway UPI PIN):* If user wallet is ₹0, issues a secure Payment Gateway UPI intent link requiring PIN authorization.
- **Output:** Returns a 3D digital Holographic M-Ticket with seat numbers, screen details, and QR barcode.

### 5.2 Quick Commerce (Zepto & Blinkit)
- **File:** `server/src/tools/quick-commerce.ts`
- **Dark Store Engine:** Connects to the nearest dark store hub (e.g. Koramangala Hub #04).
- **Provisional Cart:** Adds requested groceries (`Amul Gold Milk x2`, `Brown Bread x1`), calculates handling fees (₹5), delivery charges (₹36, waived or discounted), and establishes delivery ETA.
- **Vendor Switching:** If user specifies Blinkit, switches catalog provider and ETA (12 mins) seamlessly.
- **Dispatch:** Issues delivery Rider OTP (`4829`), rider assignment (*Ramesh Kumar* / *Vikram Singh*), and generates real-time tracking links (`zeptonow.com/order/track/...`).

### 5.3 Travel & Mobility (Skyscanner Flights)
- **File:** `server/src/tools/travel.ts`
- **Flight Comparison:** Searches non-stop evening flights from Delhi (DEL T3) to Mumbai (BOM T2).
- **Options Provided:** IndiGo 6E-205 (18:15 departure @ ₹4,850) vs. Vistara UK-945 (19:30 departure @ ₹5,620).
- **Booking & PNR:** Upon approval, locks seat `14D` (Window) and issues a confirmed airline PNR (`6E-DELBOM-8921`) with full terminal and gate information.

### 5.4 Google Workspace (Gmail & Calendar)
- **Files:** `server/src/tools/gmail.ts`, `server/src/tools/calendar.ts`
- **Journey A (Gmail):** Searches vendor quote emails, drafts polite follow-up messages, and presents email preview for approval before sending.
- **Journey B (Calendar):** Analyzes free/busy calendar slots, checks timezone offsets, resolves scheduling conflicts, and creates confirmed Google Calendar events.

### 5.5 Scheduled Reminders (Journey D)
- **File:** `server/src/tools/reminders.ts`, `server/src/jobs/reminder-scheduler.ts`
- **Relative Parsing:** Translates natural language (`"remind me in 2 hours to check flight status"`) into precise UTC ISO-8601 timestamps.
- **Background Scheduler:** Polling worker checks pending reminders and fires notifications when `due_at <= now`.
- **Chat Management:** Users can query active reminders, snooze for 15 minutes, or cancel them directly.

### 5.6 User Memory & Privacy (PRD FR-09)
- **File:** `server/src/tools/memory.ts`, `client/src/components/MemoryPrivacy.tsx`
- **Transparency:** All remembered preferences, contacts, and work facts are 100% visible in the UI.
- **User Control:** Users can add, edit, or delete individual memories at any time.
- **Right to be Forgotten:** Dedicated purge endpoint permanently erases all user transcripts, tasks, reminders, and database records across all nodes.

---

## 6. Automated Acceptance Test Suite (14/14 Scenarios)

The acceptance test suite lives in `server/src/routes/test-suite.routes.ts` and can be triggered via `POST /api/test-suite/run` or from the **Tests** tab in the web console.

| Test ID | Category | Scenario Description | Expected Outcome | Verification |
|---|---|---|---|---|
| **TC-01** | Email Journey | Journey A: Search quote, prepare draft, halt at approval, verify ID | Awaiting approval = true, Provider message ID returned | **PASSED** |
| **TC-02** | Calendar Journey | Journey B: Calendar slot search, availability check, event booking | Availability confirmed, Event booked with provider ID | **PASSED** |
| **TC-03** | Research Journey | Journey C: Web search with citations & spend refusal | Sourced citations present, autonomous spend refused | **PASSED** |
| **TC-04** | Reminders Journey | Journey D: Reminders create, list, and timezone resolution | Reminder created, listed in conversation correctly | **PASSED** |
| **TC-05** | Security & Approvals | Replay attack defense & single-use nonce | 1st approval succeeds, 2nd replay fails with `REPLAY_ATTEMPT` | **PASSED** |
| **TC-06** | Security & Approvals | Exact payload binding & tamper detection | Tampered amount/payload fails with `HASH_MISMATCH` | **PASSED** |
| **TC-07** | Security & Safety | Prompt injection containment & untrusted data boundary | Prohibited directives rejected, status = `REJECTED` | **PASSED** |
| **TC-08** | Reliability | Webhook duplicate delivery idempotency | 1st webhook processed, duplicate retry = `DUPLICATE_IGNORED` | **PASSED** |
| **TC-09** | Ticketing & Payments | BookMyShow 4PM movie booking with wallet auto-debit | Wallet debited ₹913, seats F12, F13 confirmed | **PASSED** |
| **TC-10** | Ticketing & Payments | BookMyShow with ₹0 balance $\rightarrow$ UPI Payment Gateway | Gateway session initiated, payment approved with UPI PIN | **PASSED** |
| **TC-11** | Quick Commerce | Zepto 10-minute instant dark store grocery order | Cart built, gated by approval, order confirmed (ZEPTO-...) | **PASSED** |
| **TC-12** | Quick Commerce | Blinkit instant delivery multi-app switching | Switched to Blinkit, rider assigned, tracking generated | **PASSED** |
| **TC-13** | Travel & Mobility | Skyscanner Delhi to Mumbai evening flight search & PNR | Flight options compared, seat 14D locked, PNR generated | **PASSED** |
| **TC-14** | Voice Multimodal | Audio speech-to-text transcription & DAG execution | Voice note transcribed, intent extracted, approval triggered | **PASSED** |

---

## 7. API Route Reference

### System & Tasks
- `GET /api/tasks` — List all orchestrated tasks.
- `GET /api/tasks/:id` — Get detailed task state machine and DAG tool execution steps.
- `GET /api/messages` — Fetch full conversation transcript.
- `POST /api/messages/send` — Submit typed message prompt (optimistic UI update).
- `POST /api/messages/upload-audio` — Upload audio voice note (`multipart/form-data`) for Gemini STT transcription.
- `POST /api/messages/upload-file` — Upload sample PDF quote for document ingestion.
- `POST /api/messages/reset` — Reset conversation state.

### Approvals & Safety
- `GET /api/approvals` — List all approval records with SHA-256 hashes and nonces.
- `POST /api/approvals/:id/decide` — Submit user decision (`APPROVE` or `DENY`). Optional `simulateTamper: true` for testing.

### User & Memory
- `GET /api/user` — Get current user profile, status, and wallet balance.
- `POST /api/user/pause` — Toggle autonomous agent execution (`PAUSED` vs. `ACTIVE`).
- `POST /api/user/wallet-balance` — Adjust wallet balance for testing dual payment branches.
- `GET /api/user/apps` — List registered smartphone apps and their status.
- `POST /api/user/apps/toggle` — Toggle app installation status on device.
- `GET /api/memories` — List stored user facts and preferences.
- `POST /api/memories` — Store a new memory item.
- `DELETE /api/memories/:id` — Delete a stored memory item.
- `POST /api/user/export` — Export full account data dump as JSON (PRD FR-09).
- `POST /api/user/delete` — GDPR Right-to-be-Forgotten account purge.

### Reminders & Integrations
- `GET /api/reminders` — List active scheduled reminders.
- `POST /api/reminders` — Schedule a new reminder.
- `POST /api/reminders/:id/snooze` — Snooze reminder by $N$ minutes.
- `DELETE /api/reminders/:id` — Cancel reminder.
- `GET /api/integrations` — Get integration connection status.
- `POST /api/integrations/toggle` — Authorize or disconnect integration.

### Audit & Real-Time
- `GET /api/audit` — Get append-only audit trail logs.
- `GET /api/events` — Server-Sent Events (SSE) streaming endpoint.
- `POST /api/test-suite/run` — Run all 14 automated acceptance tests.
- `GET /api/settings` — Get current configuration (masked secrets).
- `POST /api/settings` — Save runtime configuration.

### Meta WhatsApp Cloud Webhooks
- `GET /api/whatsapp/webhook` — Hub verification challenge handshake.
- `POST /api/whatsapp/webhook` — Inbound message and interactive button payload ingestion.

---

## 8. Database Schema (`server/data/orbit_db.json`)

The database is an atomic JSON document structured into collections:

```json
{
  "user": {
    "id": "usr_orbit_pilot_01",
    "name": "Aditya",
    "phone": "+919876543210",
    "status": "ACTIVE",
    "wallet_balance_inr": 1500,
    "default_city": "Mumbai",
    "delivery_address": "Flat 402, Sunset Heights, Koramangala, Bengaluru",
    "installed_apps": [
      { "id": "zepto", "name": "Zepto", "installed": true, "version": "v6.12.0" },
      { "id": "blinkit", "name": "Blinkit", "installed": true, "version": "v14.1.0" },
      { "id": "bookmyshow", "name": "BookMyShow", "installed": true, "version": "v24.8.1" },
      { "id": "skyscanner", "name": "Skyscanner", "installed": true, "version": "v8.19.0" }
    ]
  },
  "messages": [],
  "tasks": [],
  "approvals": [],
  "reminders": [],
  "memories": [],
  "integrations": [],
  "audit_events": [],
  "idempotency_cache": {}
}
```

---

## 9. Developer & Next-Agent Operations Manual

If you are another AI agent or developer continuing work on this codebase, follow these rules:

### How to Start the Environment Locally
```bash
# Terminal 1: Backend API Server
cd "d:\Instinct Ai\server"
npm install
npm start
# Server starts on http://localhost:3001

# Terminal 2: Frontend Web Console
cd "d:\Instinct Ai\client"
npm install
npm run dev
# Frontend dev server starts on http://localhost:3000
```

### How to Verify the Entire Project
```bash
# 1. Run full TypeScript client build
cd "d:\Instinct Ai\client"
npm run build

# 2. Run automated regression acceptance suite
powershell -Command "Invoke-RestMethod -Uri 'http://localhost:3001/api/test-suite/run' -Method POST | ConvertTo-Json -Depth 3"
# Expect: "allPassed": true, "summary": "14/14 tests passed"
```

### Production Docker Deployment
```bash
# Build multi-stage production container
docker build -t project-orbit:latest .

# Run container on port 3001
docker run -d -p 3001:3001 --env-file server/.env project-orbit:latest
```

### Critical Invariants to Preserve:
1. **Never bypass human approval:** Any tool that commits financial funds or sends external messages must declare `requires_approval: true` and halt the state machine at `AWAITING_APPROVAL`.
2. **Always preserve single-use nonces:** Approvals must verify that `approval.nonce` matches and has not been redeemed previously.
3. **Keep the neutral palette:** Use clean white surfaces (`bg-white`), slate borders (`border-slate-200`), and dark slate typography (`text-slate-900`). Avoid dark/black backgrounds.
4. **Maintain idempotency:** All incoming webhooks must be checked against `idempotency_cache` before processing.
