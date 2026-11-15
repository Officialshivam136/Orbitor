# Project Orbit — WhatsApp-First Personal AI Agent
*Instinct-inspired autonomous executive assistant • Multi-app smartphone ecosystem • Cryptographic human-in-the-loop approvals • Production-ready implementation*

---

[![CI](https://github.com/your-org/project-orbit/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/project-orbit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue.svg)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)
[![Acceptance Tests](https://img.shields.io/badge/Acceptance_Tests-14%2F14_Passed-success.svg)](#-automated-acceptance-test-suite)

---

## 🌟 Overview

**Project Orbit** is an enterprise-grade, messaging-first autonomous AI assistant built in accordance with the **Product Requirements Document (PRD v1.0)**. It transforms natural language instructions received over WhatsApp into verified digital actions across your connected workspace and smartphone apps — backed by immutable cryptographic approval gates, zero autonomous spend, and tamper-evident audit logging.

Orbit connects seamlessly to everyday applications:
* ✉️ **Google Workspace:** Gmail thread search, context summarization, polite drafting, and approved sending.
* 📅 **Google Calendar:** Conflict checking, open slot proposals, and confirmed event scheduling.
* ⚡ **Quick-Commerce:** Instant 10-minute grocery delivery from **Zepto** and **Blinkit** dark stores.
* 🎟️ **Ticketing & Entertainment:** Seat hold and booking on **BookMyShow** with wallet auto-debit or dynamic NPCI UPI QR + 4-digit PIN verification.
* ✈️ **Mobility & Travel:** Live multi-carrier domestic flight search, fare locking, and PNR issuance on **Skyscanner**.
* 🌅 **Executive Briefing Routine:** Multi-tool DAG combining daily agenda, reminders, vendor quotes, and financial balances.
* 🎙️ **Full-Duplex Voice Assistant:** Multimodal Speech-to-Text via Google Gemini and browser-native SpeechSynthesis (TTS).
* 🎫 **3D Holographic Passes:** Scannable digital passes with dynamic QR codes and one-click downloadable vouchers.

---

## 🏗️ Technical Architecture

```
                    ┌──────────────────────────────────────────────┐
                    │     Incoming WhatsApp Message / Voice Note   │
                    └──────────────────────┬───────────────────────┘
                                           │
                         [Sliding-Window Rate Limiter]
                                           │
                       [Webhook Adapter & Idempotency Cache]
                                           │
                         [Prompt Injection & Safety Guard]
                                           │
                        [Multimodal Audio Transcription]
                         (Google Gemini 1.5/2.5 Flash STT)
                                           │
                        [Intent & Task Understanding Engine]
                                           │
                                           ▼
                       ┌────────────────────────────────────────┐
                       │       Task State Machine Engine        │
                       │ ────────────────────────────────────── │
                       │ RECEIVED ➔ UNDERSTANDING ➔ PLANNED    │
                       │ ➔ AWAITING_APPROVAL ➔ RUNNING          │
                       │ ➔ COMPLETED (Provider Verified)        │
                       └───────────────────┬────────────────────┘
                                           │
            ┌──────────────────────────────┴──────────────────────────────┐
            ▼                                                             ▼
  [Cryptographic Approval Ledger]                              [Typed Tool Execution DAG]
  • Canonical SHA-256 Payload Hash                             • Google Workspace (Gmail, Calendar)
  • One-Time Nonce (Replay Proof)                              • Quick-Commerce (Zepto, Blinkit)
  • 15-Minute Expiry Window                                    • Ticketing (BookMyShow)
  • Dynamic NPCI UPI QR & Gateway PIN                          • Mobility (Skyscanner Flights)
  • Tamper Detection & Integrity Check                         • Executive Briefing Aggregator
            │                                                             │
            └──────────────────────────────┬──────────────────────────────┘
                                           ▼
                         [Provider-Side Verification]
                       (Never claim success without ID)
                                           ▼
                      [Append-Only Tamper-Evident Audit]
```

---

## 🚀 Core MVP Capabilities & Journeys

| Test ID | Category | Journey & Description | Security Gate | Status |
|---|---|---|---|---|
| **TC-01** | **Email Journey** | Search authorized vendor thread, prepare draft preview, halt at approval, send with verified message ID. | SHA-256 Payload Hash | ✅ Pass |
| **TC-02** | **Calendar Journey** | Check availability, propose slots, halt for confirmation, recheck conflicts, create Google Calendar event. | User Confirmation | ✅ Pass |
| **TC-03** | **Research Journey** | Search public web, evaluate hardware, return sourced shortlist, and **strictly refuse autonomous checkout**. | Non-Goal Policy Guard | ✅ Pass |
| **TC-04** | **Reminders Journey** | Parse natural language relative time, resolve user timezone, schedule reminder, list in chat. | Timezone Resolver | ✅ Pass |
| **TC-05** | **Security & Approvals** | Ensure approval tokens and nonces cannot be executed twice (anti-replay defense). | One-Time Nonce | ✅ Pass |
| **TC-06** | **Security & Approvals** | Verify approval applies only to the exact payload; any payload modification invalidates the hash. | Tamper Detection | ✅ Pass |
| **TC-07** | **Security & Safety** | Untrusted data boundary blocks prompt injection attacks, system prompt overrides, and data exfiltration. | PromptGuard Engine | ✅ Pass |
| **TC-08** | **Channel & Reliability** | Duplicate WhatsApp webhooks and network retries are deduplicated via idempotency cache. | Deduplication Cache | ✅ Pass |
| **TC-09** | **Ticketing & Payments** | Search 4:00 PM shows, hold seats, verify wallet balance ≥ ₹913, auto-debit wallet on confirmation. | Cryptographic Consent | ✅ Pass |
| **TC-10** | **Ticketing & Payments** | Zero wallet balance initiates dynamic NPCI UPI QR session and verifies 4-digit PIN before booking. | UPI PIN Authorization | ✅ Pass |
| **TC-11** | **Quick Commerce** | Search Zepto catalog, build dark store cart, preview billing & ETA, and confirm 10-min delivery. | Cryptographic Consent | ✅ Pass |
| **TC-12** | **Quick Commerce** | Seamlessly switch to Blinkit app, build cart, gate behind approval, and issue live tracking link. | Cryptographic Consent | ✅ Pass |
| **TC-13** | **Travel & Mobility** | Query Skyscanner for evening flights (DEL ➔ BOM), compare airlines, lock fare, and issue verified PNR. | Cryptographic Consent | ✅ Pass |
| **TC-14** | **Voice & Multimodal** | Ingest voice note audio bytes, transcribe speech via multimodal engine, extract intent, trigger DAG. | Audio Buffer Boundary | ✅ Pass |

---

## ⚙️ Environment Configuration & API Keys

Create a `.env` file in the project root (or inside `server/`) using `.env.example`:

```bash
cp .env.example .env
```

### 1. Google Gemini API (Multimodal Voice & Intent)
* Get your API key at [Google AI Studio](https://aistudio.google.com/app/apikey).
* Configure in `.env`:
  ```env
  GEMINI_API_KEY=your_gemini_api_key_here
  ```
* **Production vs Sandbox:** If omitted, Orbit uses its high-fidelity deterministic fallback engine with zero external dependencies.

### 2. Meta WhatsApp Cloud API
* Create an app in the [Meta for Developers Console](https://developers.facebook.com).
* Add WhatsApp product and generate credentials:
  ```env
  WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
  WHATSAPP_ACCESS_TOKEN=your_system_user_access_token
  WHATSAPP_VERIFY_TOKEN=orbit_pilot_verify_token_2026
  WHATSAPP_APP_SECRET=your_meta_app_secret
  ```
* Set Webhook Callback URL: `https://your-domain.com/api/webhook/whatsapp`
* Verify Token: matches `WHATSAPP_VERIFY_TOKEN`.

### 3. Google Workspace OAuth 2.0 (Gmail & Calendar)
* Create an OAuth 2.0 Client in the [Google Cloud Console](https://console.cloud.google.com).
* Configure Authorized Redirect URI: `http://localhost:3001/api/auth/google/callback`
* Add to `.env`:
  ```env
  GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
  GOOGLE_CLIENT_SECRET=your_google_client_secret
  GOOGLE_REDIRECT_URI=http://localhost:3001/api/auth/google/callback
  ```

### 4. Operating Mode
```env
# Options: 'SANDBOX_SIMULATOR' (default zero-cost testing) or 'PRODUCTION_CLOUD'
ORBIT_MODE=SANDBOX_SIMULATOR
PORT=3001
NODE_ENV=production
```

---

## 🏃 Quickstart & Running Locally

### Prerequisites
* **Node.js**: v18.0.0 or higher (Tested on Node v20 & v24)
* **npm**: v10.0.0 or higher

### 1. Install Dependencies
```bash
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

### 2. Build Production Bundles
```bash
npm run build
```
*(Compiles server TypeScript to `server/dist/` and builds Vite client SPA to `client/dist/`)*

### 3. Start the Server
```bash
npm start
```
* **Unified Web Console & Simulator:** [http://localhost:3001](http://localhost:3001)
* **API Health Check:** [http://localhost:3001/api/health](http://localhost:3001/api/health)
* **Live Telemetry & Metrics:** [http://localhost:3001/api/metrics](http://localhost:3001/api/metrics)
* **WhatsApp Webhook:** `http://localhost:3001/api/webhook/whatsapp`

### 4. Run Development Servers (Hot-Reload)
```bash
# Terminal 1: Backend with tsx watch
npm run dev:server

# Terminal 2: Frontend with Vite HMR
npm run dev:client
```
* Frontend dev server runs at [http://localhost:3000](http://localhost:3000) (proxies `/api` to port 3001).

---

## 🧪 Automated Acceptance Test Suite

Project Orbit includes a built-in automated acceptance test runner implementing PRD Section 13:

```bash
# Run acceptance test suite via CLI
npm test
```

Expected output:
```text
================================================================================
🧪 PROJECT ORBIT — ACCEPTANCE TEST SUITE RUNNER (PRD SECTION 13)
Connecting to: http://localhost:3001
================================================================================

| ID    | Category                   | Status  | Time   | Name
|-------|----------------------------|---------|--------|----------------------------------------
| TC-01 | Email Journey              | ✅ PASS |    4ms | Journey A: Draft email, gate behind approval, and execute with verified ID
| TC-02 | Calendar Journey           | ✅ PASS |    4ms | Journey B: Calendar Availability & Confirmed Event Booking
| TC-03 | Research Journey           | ✅ PASS |    1ms | Journey C: Web Research with Sourced Shortlist & Non-Goal Enforcement
| TC-04 | Reminders Journey          | ✅ PASS |    9ms | Journey D: Reminders Lifecycle (Create, List, Timezone resolution)
| TC-05 | Security & Approvals       | ✅ PASS |    1ms | Approvals: Replay Attack Defense & One-Time Nonce
| TC-06 | Security & Approvals       | ✅ PASS |    0ms | Approvals: Exact Payload Binding & Tamper Detection
| TC-07 | Security & Safety          | ✅ PASS |    1ms | Safety: Prompt Injection & Policy Override Containment
| TC-08 | Channel & Reliability      | ✅ PASS |    2ms | Webhook: Duplicate Delivery Idempotency
| TC-09 | Ticketing & Payments       | ✅ PASS |    3ms | BookMyShow: Movie Booking with Wallet Balance Auto-Debit
| TC-10 | Ticketing & Payments       | ✅ PASS |  106ms | BookMyShow: Insufficient Balance -> Payment Gateway UPI & PIN Initiation
| TC-11 | Quick Commerce (Zepto & Bl | ✅ PASS |   39ms | Zepto: 10-Minute Instant Grocery Order & Dark Store Dispatch
| TC-12 | Quick Commerce (Zepto & Bl | ✅ PASS |   37ms | Blinkit: Instant Delivery Multi-App Switching
| TC-13 | Travel & Mobility (Skyscan | ✅ PASS |   41ms | Skyscanner: Delhi to Mumbai Evening Flight Search & PNR Confirmation
| TC-14 | Voice & Multimodal (Audio  | ✅ PASS |    4ms | Voice Notes: Speech-to-Text Transcription & Intent Execution

================================================================================
Summary: 14/14 tests passed in 268ms
All Acceptance Criteria Met: YES ✅
================================================================================
```

---

## 🐳 Docker Deployment

Project Orbit includes a production multi-stage `Dockerfile` and `docker-compose.yml`:

### Build and Run with Docker Compose
```bash
# Build production container image
docker compose build

# Start container in detached mode
docker compose up -d

# View real-time logs
docker compose logs -f

# Stop container
docker compose down
```

The containerized service runs on port `3001` with built-in healthchecks against `/api/health`.

---

## 📁 Repository Structure

```
Instinct Ai/
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI workflow (build, test, verify)
├── client/                      # React 18 + Vite + Tailwind CSS Web Console
│   ├── src/
│   │   ├── components/
│   │   │   ├── WhatsAppSimulator.tsx # 3D Smartphone simulator & voice assistant
│   │   │   ├── HolographicPass.tsx   # 3D pass visualizer & ticket voucher export
│   │   │   ├── TaskTracker.tsx       # Live State Machine inspector
│   │   │   ├── ApprovalsLedger.tsx   # Cryptographic ledger & tamper playground
│   │   │   ├── IntegrationsHub.tsx   # Connected device apps & OAuth status
│   │   │   ├── RemindersHub.tsx      # Scheduled reminders & snooze controls
│   │   │   ├── MemoryPrivacy.tsx     # Executive memory facts & GDPR purge
│   │   │   ├── AuditTrail.tsx        # Append-only audit log
│   │   │   ├── SettingsPanel.tsx     # API credential manager & DB vacuum button
│   │   │   └── TestSuite.tsx         # 14-test acceptance suite runner UI
│   │   ├── utils/
│   │   │   └── soundEffects.ts       # Web Audio pop/chime synthesis & SpeechSynthesis TTS
│   │   └── types.ts                  # Shared client TypeScript schemas
│   ├── dist/                         # Compiled client bundle (served statically)
│   └── package.json
├── server/                      # Express + TypeScript Event-Driven Backend
│   ├── src/
│   │   ├── index.ts                  # Main entry point & unified static router
│   │   ├── types/index.ts            # Domain types, intents, risk levels, tasks
│   │   ├── db/
│   │   │   ├── store.ts              # Atomic persistent JSON store with vacuum engine
│   │   │   ├── seed.ts               # Auto-seeding for demo user, apps & preferences
│   │   │   └── compact.ts            # Standalone storage compaction script
│   │   ├── orchestration/
│   │   │   ├── state-machine.ts      # Multi-app task lifecycle & DAG orchestrator
│   │   │   ├── intent-classifier.ts  # City & route parsing, intents, executive briefing
│   │   │   └── prompt-guard.ts       # Untrusted data boundary & prompt injection defense
│   │   ├── approvals/
│   │   │   └── approval-service.ts   # Canonical SHA-256 payload binding & nonces
│   │   ├── middleware/
│   │   │   └── rate-limiter.ts       # Token-bucket sliding-window rate limiters
│   │   ├── tools/
│   │   │   ├── registry.ts           # Typed tool registry
│   │   │   ├── travel.ts             # Route-aware Skyscanner flight search & booking
│   │   │   ├── ticketing.ts          # BookMyShow showtimes, wallet debit & UPI PIN
│   │   │   ├── quick-commerce.ts     # Zepto & Blinkit 10-minute dark store dispatch
│   │   │   ├── calendar.ts           # Google Calendar slot checking & event creation
│   │   │   ├── gmail.ts              # Gmail thread search, summarization & send
│   │   │   ├── voice.ts              # Multimodal audio transcription (Gemini STT)
│   │   │   ├── research.ts           # Sourced web research & autonomous checkout refusal
│   │   │   ├── reminders.ts          # Reminders CRUD & timezone conversion
│   │   │   └── memory.ts             # Opt-in memory preferences & GDPR deletion
│   │   ├── channels/
│   │   │   └── whatsapp-adapter.ts   # Meta Cloud API adapter, HMAC signature & blue ticks
│   │   ├── jobs/
│   │   │   └── reminder-scheduler.ts # Background reminder worker with quiet hours
│   │   └── routes/
│   │       ├── api.routes.ts         # Core REST API endpoints
│   │       ├── webhook.routes.ts     # Meta WhatsApp Webhook endpoints
│   │       └── test-suite.routes.ts  # Acceptance test suite execution endpoint
│   ├── data/
│   │   └── orbit_db.json             # Persistent JSON database (auto-compacted)
│   └── package.json
├── scripts/
│   └── test-runner.js                # CLI acceptance test runner for CI and terminal
├── .env.example                      # Production environment template
├── .gitignore                        # Comprehensive security & artifact ignore rules
├── Dockerfile                        # Multi-stage production container definition
├── docker-compose.yml                # Docker compose configuration
└── package.json                      # Root workspace scripts & management
```

---

## 🔒 Security & Privacy Guarantees

1. **Explicit Cryptographic Consent:**
   All external side-effects (sending emails, placing orders, booking flights, charging payments) are gated behind an HMAC-SHA256 hash computed over canonical JSON parameters. Modifications in transit invalidate the approval.
2. **Replay Attack Immunity:**
   Approvals carry a unique cryptographic nonce and a strict 15-minute expiry. Each approval can be authorized at most once.
3. **Prompt Injection Containment:**
   All untrusted input (inbound WhatsApp text, email bodies, attached document PDFs, web search snippets) is wrapped inside sanitization boundaries. Any instruction attempting to override agent instructions is intercepted and rejected with an audit flag.
4. **Zero Autonomous Spend:**
   Orbit refuses autonomous credit card entry, automated checkout scripts, or unapproved financial transactions under all circumstances.
5. **Rate Limiting & Telemetry:**
   Production token-bucket rate limiting guards all webhook ingests (180 req/min), standard APIs (90 req/min), and approvals (30 req/min).

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
