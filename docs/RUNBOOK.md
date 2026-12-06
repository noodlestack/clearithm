# Clearithm Operations Runbook

## Health & Readiness
- Liveness: `GET /api/health`
- Readiness: `GET /api/ready`

## Reprocessing & Export Integrity
- Re-run extraction & auditing on an invoice without losing audit lineage: `POST /api/invoices/:id/reprocess`
- Verify downloaded CSV integrity against the `X-Clearithm-Export-SHA256` response header.
