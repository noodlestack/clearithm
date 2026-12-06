# Changelog

## [2.1.0] - 2026-12-06

### Added
- Integer minor-unit currency arithmetic (`server/src/services/money.ts`) with half-even rounding.
- Multi-axis `ConfidenceBreakdown`, `RoutingDecision`, `DocumentKind` (`invoice` / `credit_note`), and enriched `FieldProvenance`.
- BiDi/zero-width Unicode sanitization, prompt-injection redaction, and `BANK_DETAIL_CHANGE` fraud warnings.
- Tenant-isolated `InvoiceStore`, `Idempotency-Key` replay, `POST /api/invoices/:id/reprocess`, mandatory `correctionReason`, `X-Clearithm-Export-SHA256` CSV checksums, and `/api/ready`.
- Benchmark & QA test suite (`server/src/__tests__/benchmark.test.ts`), CI workflow, threat model, runbook, and ADR.
