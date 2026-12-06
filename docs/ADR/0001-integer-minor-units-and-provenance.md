# ADR 0001: Integer Minor-Unit Arithmetic & Multi-Axis Provenance

## Context
Accounts Payable totals require exact decimal reconciliation without IEEE-754 float drift (`0.1 + 0.2 !== 0.3`), and document-level confidence averages can mask low confidence on critical fields like `totalAmount`.

## Decision
1. Represent and reconcile all invoice math in integer minor units (`server/src/services/money.ts`) with currency-specific exponents (`JPY=0`, `KWD=3`, default `2`) and round-half-even.
2. Track `ConfidenceBreakdown.fieldMin` across critical fields and block `auto_approved` routing whenever `fieldMin < 0.85`.
