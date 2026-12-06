# Clearithm

AI-powered invoice processing, provenance verification, and approval workflow platform.

Clearithm eliminates manual AP data entry, catches invoice arithmetic discrepancies and duplicate billing before payout, and gives finance teams a crisp, auditable pipeline powered by **Google Gemini 4 (`@google/genai` Interactions API)**, **Firebase Genkit**, **Google ADK**, and **LangExtract**.

---

## Core Capabilities

- **Document Ingestion & Real PDF Engine**: Upload PDF, image, or text invoices—or generate real multi-line sample PDFs (`saas`, `hardware`, `anomaly`) directly from the UI via `pdf-lib` & `pdf-parse`.
- **Gemini 4 Structured Extraction + Zero-Key Fallback**: Uses `@google/genai` (`ai.interactions.create` with JSON schema `response_format` on `gemini-4-hydrogen`) when `GEMINI_API_KEY` is configured, and falls back seamlessly to a deterministic local parser so the full platform works out of the box.
- **Deterministic Fraud, Math & Security Audit**:
  - Line-item multiplication & `subtotal + tax === total` verification (`MATH_MISMATCH`)
  - Vendor + invoice number duplicate detection (`DUPLICATE_INVOICE`)
  - Remittance override / prompt-injection scanning (`PROMPT_INJECTION`)
  - Overdue due-date and `$10,000+` high-value alerts
- **Policy-Tiered Approval Routing**: Automatically classifies invoices into `auto_ready` (`<$1k`, low risk), `finance_manager` (`$1k–$10k`), or `vp_finance` (`>=$10k` or high risk).
- **Split-Pane Invoice Review & Stateful AI Copilot**: Inspect the source PDF side-by-side with editable fields, SHA-256 document provenance, source snippets, and a stateful **Clearithm AI Copilot** (`previous_interaction_id` on `gemini-4-neon`).
- **Analytics & Immutable Audit Ledger**: Vendor spend concentration, category breakdown, straight-through processing rate, CSV ledger export, and full audit history.

---

## Architecture

```
React 19 + Tailwind v4 + Recharts (client/)
        │
        ▼
Express 5 REST API + Audit Engine (server/)
  ├── @google/genai Interactions API (gemini-4-hydrogen / gemini-4-neon)
  ├── Genkit Typed Flows (extractInvoiceFlow, auditInvoiceRiskFlow, approvalPolicyRouterFlow)
  ├── Deterministic Auditor (math, duplicate, prompt-injection & policy router)
  ├── PDF Service (pdf-parse extraction + pdf-lib generator)
  └── Atomic JSON Repository (server/data/clearithm-db.json)

Optional Python Sidecar (ai-agents/)
  ├── Google ADK Multi-Tool AP Orchestrator (google-adk)
  └── LangExtract Source-Span Grounded Extractor (langextract)
```

---

## Quickstart

### 1. Clone & Install

```bash
git clone https://github.com/noodlestack/clearithm.git
cd clearithm
npm install
```

### 2. Configure Environment (Optional)

Copy `.env.example` to `.env` and add your Google AI Studio key if you want live Gemini 4 inference (optional—local deterministic mode works without a key):

```bash
cp .env.example .env
```

```env
PORT=4000
GEMINI_API_KEY=your_key_here
CLEARITHM_GEMINI_MODEL=gemini-4-hydrogen
CLEARITHM_AUDIT_MODEL=gemini-4-neon
```

### 3. Run Development Servers

```bash
npm run dev
```

- **Web Dashboard**: `http://localhost:5173`
- **API Server**: `http://localhost:4000/api/health`

### 4. Genkit Developer UI & Python ADK Sidecar

```bash
# Run Firebase Genkit flows UI
npm run genkit:dev

# Run Google ADK / LangExtract Python sidecar
cd ai-agents
uv sync
uv run adk web src
```

---

## Verification & Scripts

| Command | Description |
| :--- | :--- |
| `npm run typecheck` | Run TypeScript typechecking across `server` and `client` |
| `npm test` | Run Vitest unit & Supertest end-to-end API suite |
| `npm run build` | Build production server (`server/dist`) and client (`client/dist`) |

---

## API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Service status, active Gemini model, and registered Genkit flows |
| `/api/invoices` | `GET` | Filterable invoice ledger (`status`, `riskLevel`, `search`, `vendor`) |
| `/api/invoices/upload` | `POST` | Multipart upload (`file`) returning `invoice_id`, `vendor`, `amount`, `status`, and `invoice` |
| `/api/invoices/sample` | `POST` | Generate & process a real sample PDF (`saas`, `hardware`, `anomaly`) |
| `/api/invoices/:id` | `GET` | Retrieve invoice record and audit events |
| `/api/invoices/:id/file` | `GET` | Stream uploaded/generated source PDF |
| `/api/invoices/:id` | `PATCH` | Edit extracted fields and re-run deterministic audit |
| `/api/invoices/:id/approve` | `POST` | Approve invoice with optional reviewer note |
| `/api/invoices/:id/reject` | `POST` | Reject invoice with optional reviewer note |
| `/api/invoices/:id/ask` | `POST` | Ask Clearithm AI Copilot (stateful `previous_interaction_id`) |
| `/api/invoices/export/csv` | `GET` | Download CSV ledger export |
| `/api/analytics` | `GET` | Pipeline KPIs, vendor spend, and category metrics |
| `/api/audit-log` | `GET` | Immutable SHA-256 provenance and action log |

---

## License

GNU General Public License v3.0 — see [LICENSE](./LICENSE).
