# Clearithm Architecture

```mermaid
flowchart TD
    UI["React 19 Review Cockpit (client/)"]
    API["Express 5 Tenant-Scoped API (server/src/routes/invoices.ts)"]
    IDEM["Idempotency & Tenant Store (server/src/db/store.ts)"]
    SAN["Untrusted Text Sanitizer + Bank Fingerprinter"]
    EXT["Gemini 4 Interactions / Deterministic Extractor"]
    AUD["Integer Minor-Unit Auditor + Multi-Axis Confidence Router"]

    UI --> API
    API --> IDEM
    API --> SAN --> EXT --> AUD
    AUD --> IDEM
```
