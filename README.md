# Duplicate Invoice Checker for ProcIndex

A free AP tool built to sit next to the eight on [procindex.com/tools](https://procindex.com/tools): paste a bill register and it finds the bills that would be paid twice, and says what to hold before the payment run.

**Live:** https://procindex-by-dhruv.pages.dev

It follows the match tiers in ProcIndex's own guide, [Duplicate payments and vendor master controls](https://procindex.com/blog/duplicate-payments-vendor-master):

| Match | Example | Action |
|---|---|---|
| Exact duplicate | same vendor record, reference and amount | hold, void the copy |
| Same reference, keyed differently | `INV-00451` / `INV 451` / `inv451` | hold, compare lines and PO |
| Same bill under two vendor records | "Pelmire Steel Supply" / "Pelmire Steel Supply, Inc." | hold, route to vendor master owner |
| Reference differs by one character | `77812` / `77821`, same amount | hold, open both source invoices |
| Revised bill, original still open | same reference, different amount | pay the revision after the original is credited |
| Same amount, different reference | same vendor and amount within N days | review |
| Recurring bill | same amount about monthly | allow with evidence (not held) |

Groups where two bills are already paid move to the top with recovery steps (refund, or a written offset against the next bill).

## Code

- `src/duplicates.ts`: the engine. Pure TypeScript, no DOM, no dependencies: reference and vendor normalization, one-edit distance (substitution, insertion, deletion, adjacent swap), pairwise classification, union-find grouping by strongest match, totals; plus a CSV/TSV parser with header aliases (`Supplier`, `Invoice #`, `Bill date`…) and row/field errors.
- `src/page.ts`: the browser controller (editable table, paste from Excel/ERP export, live results, CSV download). Runs entirely in the browser; nothing is uploaded.
- `test/duplicates.test.ts`: 12 tests with `node:test`.
- `web/`: the live page (Vite, React, Tailwind 4, framer-motion, lenis) on ProcIndex's tokens and film stills. It imports the engine straight from `src/`. `cd web && npm install && npm run build`.
- `public/`: an earlier static version. It reuses ProcIndex's own stylesheet and tool-page classes (IBM Plex, `tool-panel`, `match-result`…), so it drops into their Astro `/tools` section as a page.

## Run

Node 23.6+ runs the TypeScript directly.

```sh
node --test test/           # 12 tests
node build.mjs              # strips types into public/js
npx serve public            # or any static server
```

Porting into the Astro site: copy `src/duplicates.ts` and `src/example.ts` into `src/lib/`, the `<main>` of `public/index.html` into `src/pages/tools/duplicate-invoice-checker.astro`, and `src/page.ts` into the page's `<script>`.

---
Unsolicited build by [Dhruv Paleja](https://github.com/dhruvpaleja), not affiliated with ProcIndex. The example bills are fictional.
