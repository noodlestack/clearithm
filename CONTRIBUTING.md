# Contributing to Clearithm

```bash
npm install
npm run typecheck
npm test
npm run build
```

- Financial totals must use `server/src/services/money.ts` integer minor-unit helpers (never raw IEEE-754 floating-point sums).
- Every extracted field edit must preserve provenance and supply a `correctionReason`.
- Use Conventional Commits.
