# Clearithm Threat Model

| Asset / Surface | Threat | Mitigation |
| :--- | :--- | :--- |
| Invoice document text | Prompt injection / remittance override directives | `sanitizeUntrustedDocumentText` strips directives and BiDi chars before LLM prompts; flags `PROMPT_INJECTION` |
| Vendor bank details | Silent BEC bank-account swap across invoices | `extractBankFingerprint` compares SHA-256 bank fingerprint against prior vendor records (`BANK_DETAIL_CHANGE`) |
| Multi-tenant API | Cross-tenant invoice or audit log read/write | `X-Tenant-Id` scoping enforced on all `InvoiceStore` reads, writes, file downloads, and CSV exports |
| Financial arithmetic | Floating-point rounding drift | Exact integer minor-unit arithmetic (`server/src/services/money.ts`) |
| Duplicate billing | Replayed uploads or identical invoices | `Idempotency-Key` replay cache + SHA-256 binary & vendor+number duplicate detection |
