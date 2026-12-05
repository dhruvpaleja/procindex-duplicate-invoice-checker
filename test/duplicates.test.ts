import { test } from "node:test";
import assert from "node:assert/strict";
import { findDuplicates, normalizeReference, normalizeVendor, oneEditApart, parseRegister, splitRows, parseDate, parseAmount } from "../src/duplicates.ts";
import { EXAMPLE } from "../src/example.ts";

const reg = (text: string) => parseRegister(splitRows(text)).bills;
const kinds = (text: string, o = {}) => findDuplicates(reg(text), o).groups.map((g) => g.kind);
const H = "Vendor,Invoice number,Invoice date,Amount,Status\n";

test("reference normalization matches the blog's examples", () => {
  for (const r of ["INV-00451", "INV 451", "inv451", "Invoice #451", "451"]) assert.equal(normalizeReference(r), "451");
  assert.equal(normalizeReference("PA-07"), "PA07");
  assert.equal(normalizeReference("NORTH-12"), "NORTH12"); // "NO" only stripped before digits
});

test("vendor normalization drops punctuation and legal suffixes", () => {
  assert.equal(normalizeVendor("Pelmire Steel Supply, Inc."), "pelmire steel supply");
  assert.equal(normalizeVendor("The Keller Electric Co"), "keller electric");
  assert.equal(normalizeVendor("A & B Concrete LLC"), "a and b concrete");
});

test("one edit: substitution, insertion, deletion, adjacent swap", () => {
  assert.ok(oneEditApart("77812", "77821"));
  assert.ok(oneEditApart("77812", "77813"));
  assert.ok(oneEditApart("77812", "7812"));
  assert.ok(!oneEditApart("77812", "78821"));
  assert.ok(!oneEditApart("77812", "77812"));
});

test("example register: one group per planted case, strongest first", () => {
  const r = findDuplicates(reg(EXAMPLE));
  assert.deepEqual(r.groups.map((g) => [g.kind, g.bills.map((b) => b.row)]), [
    ["reformatted", [6, 7]],      // Northgate, paid twice, sorts first
    ["exact", [4, 5]],
    ["two-records", [2, 3]],
    ["one-char", [8, 9]],
    ["revised", [10, 11]],
    ["same-amount", [15, 16]],
    ["recurring", [12, 13, 14]],
  ]);
  assert.equal(r.billCount, 18);
  assert.equal(r.paidTwiceCents, 1_296_000);
  assert.equal(r.atRiskCents, 8_625_000 + 1_842_000 + 231_540 + 978_000 + 64_000);
  assert.equal(r.holdCount, 6);
  assert.equal(r.recurringCount, 1);
  assert.ok(r.groups[0].paidTwice && /refund/.test(r.groups[0].next));
});

test("monthly rent is allowed, not held", () => {
  const g = findDuplicates(reg(H + "Harbor,HR-1,2026-09-01,4200,Paid\nHarbor,HR-2,2026-10-01,4200,Paid")).groups;
  assert.equal(g.length, 1);
  assert.equal(g[0].kind, "recurring");
  assert.equal(g[0].hold, false);
  assert.equal(g[0].atRiskCents, 0);
});

test("same amount far apart and not monthly is not flagged", () => {
  assert.deepEqual(kinds(H + "Acme,100,2026-01-01,500,Open\nAcme,200,2026-03-15,500,Open"), []);
});

test("same-amount window is configurable", () => {
  const t = H + "Acme,100,2026-01-01,500,Open\nAcme,200,2026-01-12,500,Open";
  assert.deepEqual(kinds(t), []);
  assert.deepEqual(kinds(t, { sameAmountDays: 14 }), ["same-amount"]);
});

test("amount tolerance treats near amounts as the same", () => {
  const t = H + "Acme,INV-9,2026-01-01,500.00,Open\nAcme,INV 9,2026-01-02,500.04,Open";
  assert.deepEqual(kinds(t), ["revised"]);
  assert.deepEqual(kinds(t, { amountToleranceCents: 5 }), ["reformatted"]);
});

test("different suppliers with the same reference are not duplicates", () => {
  assert.deepEqual(kinds(H + "Acme,1001,2026-01-01,500,Open\nZenith Supply,1001,2026-01-01,500,Open"), []);
});

test("three copies of one bill form one group and count two at risk", () => {
  const r = findDuplicates(reg(H + "Acme,77,2026-01-01,100,Open\nAcme,77,2026-01-02,100,Open\nAcme,0077,2026-01-03,100,Open"));
  assert.equal(r.groups.length, 1);
  assert.equal(r.groups[0].kind, "exact");
  assert.equal(r.groups[0].bills.length, 3);
  assert.equal(r.atRiskCents, 20_000);
});

test("parser: header aliases, column order, quoted CSV, errors", () => {
  const p = parseRegister(splitRows('Amount,Supplier,Invoice #,Bill date\n"1,250.00",Acme,A-1,11/04/2026\n12x,Acme,,2026-13-01'));
  assert.equal(p.bills.length, 1);
  assert.deepEqual([p.bills[0].vendor, p.bills[0].amountCents, p.bills[0].date], ["Acme", 125_000, "2026-11-04"]);
  assert.equal(p.errors.length, 2);
  assert.match(p.errors[0], /reference is blank/);
  assert.match(p.errors[1], /not a date/);
  assert.equal(parseDate("2026-02-30"), null);
  assert.equal(parseAmount("(45.10)"), -4510);
});

test("missing header column is reported", () => {
  const p = parseRegister(splitRows("Vendor,Amount\nAcme,10"));
  assert.match(p.errors.join(" "), /reference/);
});
