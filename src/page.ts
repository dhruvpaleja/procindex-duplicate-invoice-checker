// Browser controller for the Duplicate Invoice Checker page.
import { findDuplicates, parseRegister, splitRows, headerField, money, KIND_LABEL, type Bill, type Group } from "./duplicates.ts";
import { EXAMPLE } from "./example.ts";

const MAX_BILLS = 5000;
const COLS = ["vendor", "reference", "date", "amount", "status"] as const;
const LABELS = ["Vendor record", "Invoice number", "Invoice date", "Amount", "Status"];
type Row = Record<(typeof COLS)[number], string>;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const tbody = $<HTMLTableSectionElement>("rows");
let rows: Row[] = [];
let last: { groups: Group[]; settings: string } | null = null;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function fromText(text: string): Row[] {
  const cells = splitRows(text);
  if (!cells.length) return [];
  const map = cells[0].map(headerField);
  const hasHeader = map.some(Boolean);
  const idx = COLS.map((k, i) => (hasHeader ? map.indexOf(k) : i));
  return cells.slice(hasHeader ? 1 : 0).map((r) => Object.fromEntries(COLS.map((k, i) => [k, idx[i] >= 0 ? r[idx[i]] ?? "" : ""])) as Row);
}

function renderInputs() {
  tbody.innerHTML = rows.map((r, i) => `<tr>${COLS.map((k, j) =>
    `<td><input type="text" data-i="${i}" data-k="${k}" value="${esc(r[k])}" aria-label="Bill ${i + 1}, ${LABELS[j].toLowerCase()}"${k === "amount" ? ' inputmode="decimal"' : ""}></td>`).join("")}
    <td><button type="button" class="match-remove" data-remove="${i}" aria-label="Remove bill ${i + 1}">×</button></td></tr>`).join("");
}

function settings() {
  const days = parseInt(($<HTMLInputElement>("days").value || "0").trim(), 10);
  const tol = Math.round(parseFloat(($<HTMLInputElement>("tol").value || "0").replace(/[$,]/g, "")) * 100);
  return { days: Number.isFinite(days) && days >= 0 ? days : NaN, tol: Number.isFinite(tol) && tol >= 0 ? tol : NaN, scope: $<HTMLSelectElement>("scope").value };
}

function run() {
  const s = settings();
  // Rows go straight to the parser with no header, so row n in the result is row n in the table.
  const parsed = parseRegister(rows.map((r) => COLS.map((k) => r[k].trim())), false);
  const errors = [...parsed.errors];
  if (Number.isNaN(s.days)) errors.unshift("Days apart must be a whole number, 0 or more.");
  if (Number.isNaN(s.tol)) errors.unshift("Amount tolerance must be a dollar amount, 0 or more.");
  if (rows.length > MAX_BILLS) errors.unshift(`Check up to ${MAX_BILLS.toLocaleString()} bills at a time. You have ${rows.length.toLocaleString()}.`);
  if (rows.filter((r) => COLS.some((k) => r[k].trim())).length < 2) errors.unshift("Add at least two bills.");
  document.querySelectorAll<HTMLInputElement>("#rows input").forEach((el) => el.removeAttribute("aria-invalid"));
  for (const f of parsed.fields)
    document.querySelector<HTMLInputElement>(`#rows input[data-i="${f.row - 1}"][data-k="${f.field}"]`)?.setAttribute("aria-invalid", "true");
  const invalid = $("dup-invalid"), out = $("dup-output");
  if (errors.length) {
    invalid.hidden = false; out.hidden = true;
    $("dup-errors").innerHTML = errors.slice(0, 8).map((e) => `<li>${esc(e)}</li>`).join("") + (errors.length > 8 ? `<li>and ${errors.length - 8} more.</li>` : "");
    $("dup-status").textContent = "Fix the highlighted fields to see the result.";
    return;
  }
  invalid.hidden = true; out.hidden = false;
  const bills: Bill[] = s.scope === "unpaid" ? parsed.bills.filter((b) => b.status !== "paid") : parsed.bills;
  const r = findDuplicates(bills, { sameAmountDays: s.days, amountToleranceCents: s.tol });
  last = { groups: r.groups, settings: `Same amount within ${s.days} days; amount tolerance ${money(s.tol)}; compared ${s.scope === "unpaid" ? "open and scheduled bills" : "open, scheduled and paid bills"}` };

  const held = r.groups.filter((g) => g.hold);
  $("out-headline").textContent = r.paidTwiceCents ? "Recover a payment, then hold bills" : r.holdCount ? `Hold ${r.holdCount} bill${r.holdCount === 1 ? "" : "s"}` : "Nothing to hold";
  $("out-detail").textContent = held.length
    ? `${held.length} group${held.length === 1 ? "" : "s"} of bills look like the same invoice. ${money(r.atRiskCents)} would go out twice in the next run if nothing is held${r.paidTwiceCents ? `, and ${money(r.paidTwiceCents)} has already been paid twice` : ""}. The remaining bills have no likely duplicate.`
    : `None of the ${r.billCount} bills looks like a copy of another.${r.recurringCount ? " Recurring bills are listed below for the record." : ""}`;
  $("out-bills").textContent = r.billCount.toLocaleString();
  $("out-risk").textContent = money(r.atRiskCents);
  $("out-paid").textContent = money(r.paidTwiceCents);
  $("out-recurring").textContent = String(r.recurringCount);
  $("out-hold").textContent = String(r.holdCount);

  $("dup-result-rows").innerHTML = r.groups.map((g) => {
    const cls = g.paidTwice || g.hold ? "is-exception" : "is-info";
    const label = g.paidTwice ? "Paid twice" : KIND_LABEL[g.kind];
    const vendors = [...new Set(g.bills.map((b) => b.vendor.trim()))];
    const billList = g.bills.map((b) => `<span>Row ${b.row}: ${esc(b.reference)}, ${b.date}${b.status ? `, ${b.status}` : ""}${vendors.length > 1 ? `, ${esc(b.vendor)}` : ""}</span>`).join("");
    const amounts = [...new Set(g.bills.map((b) => money(b.amountCents)))].join(" / ");
    return `<tr data-status="${g.hold ? "exception" : "info"}">
      <td data-label="Vendor">${esc(vendors[0])}</td>
      <td data-label="Result"><strong class="match-status ${cls}">${label}</strong><span>${esc(g.why)}</span></td>
      <td data-label="Bills"><strong>${g.bills.length} bills</strong>${billList}</td>
      <td data-label="Amount"><strong>${amounts}</strong>${g.atRiskCents ? `<span>${money(g.atRiskCents)} ${g.paidTwice ? "paid twice" : "at risk"}</span>` : "<span>Not held</span>"}</td>
      <td data-label="Next step">${esc(g.next)}</td></tr>`;
  }).join("");
  $("dup-none").hidden = r.groups.length > 0;
  ($("dup-result-rows").closest(".match-result-wrap") as HTMLElement).hidden = r.groups.length === 0;
  $("dup-status").textContent = `Checked ${r.billCount} bills: ${r.groups.length} group${r.groups.length === 1 ? "" : "s"} found.`;
}

function csv() {
  if (!last) return;
  const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [["Group", "Result", "Row", "Vendor", "Invoice number", "Invoice date", "Amount", "Status", "Hold", "Why", "Next step"].map(q).join(",")];
  last.groups.forEach((g, i) => g.bills.forEach((b, j) => lines.push([i + 1, g.paidTwice ? "Paid twice" : KIND_LABEL[g.kind], b.row, b.vendor, b.reference, b.date,
    (b.amountCents / 100).toFixed(2), b.status, g.hold ? (j === 0 ? "Keep" : "Hold") : "Allow", g.why, g.next].map(q).join(","))));
  lines.push("", q("Settings") + "," + q(last.settings));
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "duplicate-invoice-check.csv" });
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function load(text: string) { rows = fromText(text); renderInputs(); run(); }

tbody.addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement;
  if (!t.dataset.k) return;
  rows[+t.dataset.i!][t.dataset.k as (typeof COLS)[number]] = t.value;
  run();
});
tbody.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-remove]");
  if (!b) return;
  rows.splice(+b.dataset.remove!, 1); renderInputs(); run();
});
$("dup-add").addEventListener("click", () => {
  rows.push({ vendor: "", reference: "", date: "", amount: "", status: "" }); renderInputs();
  tbody.querySelector<HTMLInputElement>(`input[data-i="${rows.length - 1}"]`)?.focus(); run();
});
$("dup-reset").addEventListener("click", () => load(EXAMPLE));
$("dup-clear").addEventListener("click", () => { rows = []; renderInputs(); run(); });
$("paste-use").addEventListener("click", () => {
  const t = $<HTMLTextAreaElement>("paste").value;
  const next = fromText(t);
  const st = $("paste-status");
  if (!next.length) { st.textContent = "No rows found. Paste at least one row."; st.dataset.error = "true"; return; }
  st.textContent = `${next.length} bill${next.length === 1 ? "" : "s"} loaded.`; delete st.dataset.error;
  rows = next; renderInputs(); run();
});
["days", "tol", "scope"].forEach((id) => $(id).addEventListener("input", run));
$("dup-download").addEventListener("click", csv);
load(EXAMPLE);
