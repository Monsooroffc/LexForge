<div align="center">

# LEXFORGE

### *Where Laws Collide, Intelligence Resolves.*

**Evidence-Driven Cross-Jurisdictional Regulatory Conflict Resolver & Compliance Architecture Platform**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x%2F7.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.x-111827?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Gemini AI](https://img.shields.io/badge/Google_GenAI-Multi--Agent-315EFB?style=flat-square)](https://ai.google.dev/)
[![Vercel Ready](https://img.shields.io/badge/Deploy-Vercel_Ready-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

> **Legal Disclaimer:** LexForge provides compliance-engineering drafts and technical analysis for informational purposes only. It does not provide formal legal counsel, determine legal liability, or replace review by qualified legal professionals.

---

## Why LexForge?

Global product and engineering teams routinely collide with contradictory legal mandates across jurisdictions—for example, **EU GDPR** right-to-erasure and 72-hour breach reporting rules colliding with **India RBI** strict payment-data localization and 6-hour CERT-In incident reporting, or **US SEC Rule 17a-4** 6-year immutable WORM retention colliding with data-deletion mandates.

Ordinary legal chatbots hallucinate statutory citations and hand-wave technical architecture. **LexForge is not a chatbot.** It is a deterministic, evidence-traced legal-engineering workspace where:

- Every statutory obligation and conflict must match an **exact verbatim passage** inside your uploaded legal corpus.
- Unsupported or fabricated citations are **automatically rejected as `UNVERIFIED`**.
- Five specialized AI agents collaborate sequentially to turn raw statutes into an **18-column formal conflict matrix**, an **interactive 6-column regulatory conflict graph**, an **evidence-linked compliant technical architecture**, an **exportable policy specification**, and a **live regulatory amendment blast-radius simulator**.

---

## Core Innovations & Features

### 1. Zero-Fabrication Legal Evidence Engine
- **Multi-Format Ingestion:** Upload official **PDF**, **DOCX**, or **TXT** legal corpora (drag-and-drop or batch upload) or paste statutory text directly.
- **Exact Provenance Preservation:** Retains document identity, page numbers, statutory section identifiers (`Article 17`, `Clause 2`, `Rule 17a-4(f)`), and exact character offsets.
- **Deterministic Verbatim Verification:** Every AI-extracted quote is verified character-for-character against the indexed corpus before reaching the UI.
- **Live Citation Validator Sandbox:** Test real corpus quotations vs. fabricated citations on demand inside **Audit & Evidence**.
- **Slide-Over Evidence Inspector:** Click any citation ID or quotation anywhere in the platform to highlight the exact verbatim text inside the original uploaded statute.

### 2. Five-Agent Orchestrated Intelligence Engine
| Agent | Role | Core Output |
| :--- | :--- | :--- |
| **Agent 01** | **Legal Researcher** | Retrieves relevant statutory sections from the uploaded corpus with anti-prompt-injection isolation |
| **Agent 02** | **Obligation Extractor** | Extracts duties, prohibitions, conditional obligations, rights, statutory deadlines, and territorial scope |
| **Agent 03** | **Regulatory Conflict Detector** | Compares obligations across jurisdictions with anti-false-positive classification (`DIRECT_CONFLICT`, `CONDITIONAL_CONFLICT`, `APPARENT_CONFLICT`, `COMPATIBLE_OBLIGATIONS`, `INSUFFICIENT_EVIDENCE`) |
| **Agent 04** | **Compliance Architecture Engineer** | Designs regional data-residency topologies, cross-border data-flow controls, **Architecture Proof** safeguards, and full **Policy Specifications** |
| **Agent 05** | **Regulatory Amendment Monitor** | Injects hypothetical draft clauses (permanently tagged `SIMULATED — NOT VERIFIED LAW`), computes **Compliance Blast-Radius**, and generates before/after diffs with version history |

### 3. Mandatory Rights Protection Engine
A deterministic server-side audit layer inspects proposed technical safeguards to ensure non-negotiable statutory **erasure rights** and **breach notification windows** are never weakened, bypassed, or silently extended.

### 4. Visual Legal-Engineering Workspaces (10 Views)
1. **Overview Command Center** — Live workspace KPIs, Evidence Verification Health bar, Multi-Agent pipeline status, and one-click browser snapshot restore.
2. **Guided 5-Step New Analysis Intake** — Corpus check → Feature brief → Indexed jurisdiction scoping → Data flows & retention → Review & launch.
3. **Legal Corpus Workspace** — Drag-and-drop upload, statutory text paste, instant section search, verbatim preview, and full workspace JSON backup export.
4. **Multi-Agent Activity** — Real-time execution stages, timings, input/output audit logs, and Agent 02 extracted obligations table.
5. **18-Column Formal Conflict Matrix** — Filter by jurisdiction or conflict class, search by statute section, sort by severity, expand full two-sided audits.
6. **Interactive Regulatory Conflict Graph** — 6-column SVG dependency graph tracing *Jurisdictions → Statutes → Obligations → Conflicts → App Components → Technical Workarounds*.
7. **Compliant Architecture Designer** — Regional storage clusters, cross-border transfer allow/block rules, Mandatory Rights Protection audit, and Architecture Proof cards.
8. **Policy Specifications** — Structured 9-section policy specification with Policy-to-Statute traceability table and one-click **Markdown** / **JSON** export.
9. **Regulatory Amendment Simulator** — Isolated hypothetical clause simulator showing **Compliance Blast-Radius** (affected services, DB regions, data flows, permissions, policies, conflicts) and before/after diffs.
10. **Audit & Evidence Ledger** — Verification summary, automatically blocked fabrications log, filterable evidence ledger, and live deterministic citation validator.

---

## System Architecture

```text
┌────────────────────────────────────────────────────────────────────────────┐
│  React 19 + TypeScript + Tailwind CSS v4 + Motion (10 Workspace Views)     │
│  + Slide-Over Verbatim Evidence Inspector + Browser Snapshot Backup        │
└───────────────────────────────────┬────────────────────────────────────────┘
                                    │  REST API (/api/*)
                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  Express API Factory (server/app.ts)                                       │
│    • Local / Node / Cloud Run Entrypoint:  server.ts (Port 3000)           │
│    • Vercel Serverless Entrypoint:         api/index.ts + vercel.json      │
├────────────────────────────────────────────────────────────────────────────┤
│  server/config/modelConfig.ts   → Server-side @google/genai + 503 failover │
│  server/engine/documentParser.ts→ PDF / DOCX / TXT section chunker         │
│  server/engine/verifier.ts      → Deterministic verbatim & rights verifier │
│  server/engine/agents/          → Agents 01–05 + central orchestrator      │
│  server/storage/store.ts        → Atomic JSON store / ephemeral fallback   │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 20+**
- A **Google Gemini API key** (`GEMINI_API_KEY`)

### 1. Clone & Install
```bash
git clone https://github.com/<your-username>/lexforge.git
cd lexforge
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env` and set your server-side Gemini API key:
```env
GEMINI_API_KEY="your_gemini_api_key_here"
LEXFORGE_GEMINI_MODEL="gemini-3.1-flash-lite"
APP_URL="http://localhost:3000"
```

### 3. Run Deterministic Unit & Integration Tests
```bash
npm test
```
Runs 14 automated unit and REST API integration tests covering PDF/DOCX/TXT ingestion, exact verbatim citation verification, fabricated quote rejection, two-sided conflict proof, Mandatory Rights Protection checks, independent amendment blast-radius & isolation, and Express API endpoints.

### 4. Start Development Server
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser. Click **Load Sample Corpus** on the Overview screen to try the full EU GDPR + India RBI/CERT-In + US SEC 17a-4/CCPA demonstration scenario immediately, or upload your own official statutory PDFs/DOCX/TXT files.

To test **Agent 05 (Regulatory Amendment Simulator)** independently without first running Agents 01–04, open **Amendment Simulator** and click **Load Verifiable Test Baseline** (`POST /api/simulator/load-test-baseline`), which constructs a pre-verified baseline directly from your indexed corpus chunks using deterministic verbatim checks.

---

## Deploying to Vercel

LexForge ships with **`vercel.json`** and **`api/index.ts`** pre-configured so both the Vite SPA frontend and the full Express `/api/*` backend deploy seamlessly on Vercel:

1. **Push this repository to GitHub.**
2. Go to **[vercel.com/new](https://vercel.com/new)** and import your GitHub repository.
3. Keep the detected settings (handled automatically by `vercel.json`):
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variables in **Project Settings → Environment Variables**:
   | Variable | Required | Value |
   | :--- | :--- | :--- |
   | `GEMINI_API_KEY` | **Yes** | Your Google Gemini API key |
   | `LEXFORGE_GEMINI_MODEL` | Optional | `gemini-3.1-flash-lite` (default, with automatic 503 failover to `gemini-4-hydrogen`) |
5. Click **Deploy**.

> **Persistence Note for Serverless Runtimes:** On read-only serverless filesystems (such as Vercel Functions), LexForge automatically switches to `ephemeral-memory` mode and activates **Browser Snapshot Backup** (`localStorage`) plus **Export Backup JSON** so you can restore your indexed corpus and analyses with one click across cold starts. For durable multi-user production hosting, attach PostgreSQL or Firestore to `server/storage/store.ts`.

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check, active Gemini model config, and storage mode |
| `GET` | `/api/state` | Fetch indexed corpus documents, analyses, and demo presets |
| `POST` | `/api/corpus/upload` | Upload PDF, DOCX, or TXT legal statutes (multipart, up to 10 MB each) |
| `POST` | `/api/corpus/text` | Ingest raw pasted statutory text |
| `POST` | `/api/corpus/load-sample` | Load illustrative EU, India, and US demonstration excerpts |
| `DELETE` | `/api/corpus/:id` | Remove an indexed document |
| `POST` | `/api/verify-citation` | Live deterministic verbatim citation verification |
| `POST` | `/api/analyses/run` | Launch the 5-agent compliance & conflict analysis pipeline |
| `GET` | `/api/runs/:runId` | Poll live agent execution status and timings |
| `POST` | `/api/simulator/load-test-baseline` | Construct a corpus-verified `v1` baseline for independent Agent 05 testing |
| `POST` | `/api/analyses/:id/simulate` | Run Agent 05 isolated regulatory amendment simulation |
| `GET` | `/api/analyses/:id/export` | Export report (`?format=markdown` or `?format=json`) |
| `POST` | `/api/workspace/restore` | Restore workspace snapshot into server memory/storage |

---

## Scripts

```bash
npm run dev      # Start full-stack Express + Vite dev server on port 3000
npm run lint     # Strict TypeScript check (tsc --noEmit)
npm run build    # Production Vite build to dist/
npm start        # Run production Express server serving dist/ + /api/*
npm test         # Run node:test suite (API integration, parser, verifier, rights & amendment tests)
```

---

## Security & Trust Architecture

- **Zero Client-Side Secrets:** `GEMINI_API_KEY` is strictly server-side and never bundled into browser assets.
- **Model Config Guard:** `LEXFORGE_GEMINI_MODEL` is strictly validated against a Gemini model ID pattern so misconfigured secrets never leak or break requests.
- **Untrusted Input Validation:** All JSON API endpoints validate payloads with **Zod**; uploaded documents are parsed strictly in memory as text data and isolated inside prompt boundaries against indirect prompt injection.
- **Simulation Isolation:** Hypothetical amendments are never written into the verified legal corpus and remain permanently labeled `SIMULATED — NOT VERIFIED LAW`.

---

## Limitations & Scope Boundaries

LexForge prioritizes deterministic honesty over synthetic completeness:

1. **Closed-World Corpus Scope:** Agent 01–04 outputs are strictly bounded to the uploaded or pasted documents. Statutes, case law, regulatory guidance, or statutory exceptions omitted from the supplied corpus are reported as `INSUFFICIENT_EVIDENCE` / `REVIEW_REQUIRED` rather than filled from unverified model memory.
2. **Document Parsing Assumptions:** `documentParser.ts` extracts text from selectable PDFs, DOCX files, and TXT files. Scanned image-only PDFs without embedded text layers (no OCR) or non-standard section headings are flagged with explicit `parseWarnings` rather than silently discarded.
3. **Chunk Context Cap for LLM Analysis:** To preserve deterministic latency and prompt stability, Agent 01 selects up to 32 highest-relevance candidate chunks across the scoped jurisdictions; very large multi-hundred-page statutes should be scoped or uploaded by relevant chapters/articles.
4. **LLM Dependency for Live Synthesis:** Multi-agent synthesis (`Agents 01–05`) requires a valid server-side `GEMINI_API_KEY`. When unconfigured or rate-limited, synthesis endpoints explicitly return HTTP `503` while deterministic ingestion, verbatim citation verification (`POST /api/verify-citation`), and standalone engine tests continue to operate offline.
5. **Advisory Compliance-Engineering Output Only:** LexForge generates technical architecture drafts, blast-radius estimates, and evidence-traced policy specifications; it does not render binding legal opinions or eliminate qualified counsel review.
6. **Single-Node Persistence by Default:** Local deployments persist state atomically to `data/lexforge-store.json`, whereas read-only serverless runtimes (Vercel) run in `ephemeral-memory` with browser `localStorage` snapshot backup (`POST /api/workspace/restore`) unless connected to an external database.

---

## Requirement-to-Feature Verification Checklist

See **[VERIFICATION_CHECKLIST.md](./VERIFICATION_CHECKLIST.md)** for the full requirement-to-feature matrix—or open **Audit & Evidence → Challenge 06 Checklist** inside the running web app to inspect live requirement status, code modules, REST endpoints, and jump directly to each demonstrable feature.

---

## License

Apache-2.0

