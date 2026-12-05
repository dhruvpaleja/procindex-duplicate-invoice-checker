// Duplicate invoice detection for an AP bill register.
// Pure functions, no DOM: the same module runs in the browser page and under `node --test`.

                                                        

                       
                                                                        
                                                                
                                                                     
                                         
                                        
                 
 

                          
                                                                                                               
                                                                                          
 

export const DEFAULTS          = { sameAmountDays: 7, amountToleranceCents: 0 };

                  
                                                                       
                                                                               
                                                                                       
                                                                            
                                                                     
                                                                              
                     // same vendor + amount on a monthly rhythm: allowed with evidence

export const KIND_ORDER         = ["exact", "reformatted", "two-records", "one-char", "revised", "same-amount", "recurring"];

export const KIND_LABEL                       = {
  exact: "Exact duplicate",
  reformatted: "Same reference, keyed differently",
  "two-records": "Same bill under two vendor records",
  "one-char": "Reference differs by one character",
  revised: "Revised bill, original still open",
  "same-amount": "Same amount, different reference",
  recurring: "Recurring bill",
};

                        
             
                
                                                                                            
                                                                              
                                                                                        
              
               
 

                         
                  
                    
                                              
                                                                               
                                                               
                                                            
 

const PREFIX = /^(?:INVOICE|INV|BILL|NO|NUM|REF)+(?=\d)/;
const VENDOR_SUFFIX = new Set(["inc", "incorporated", "llc", "ltd", "limited", "co", "corp", "corporation", "company", "the", "lp", "llp", "plc"]);

/** "INV-00451", "inv 451", "Invoice #451" -> "451". Keeps letters inside the number ("A-77" -> "A77"). */
export function normalizeReference(ref        )         {
  let r = ref.toUpperCase().replace(/[^A-Z0-9]/g, "");
  r = r.replace(PREFIX, "");
  r = r.replace(/^0+(?=\d)/, "");
  return r;
}

/** "Pelmire Steel Supply, Inc." and "PELMIRE STEEL SUPPLY" -> "pelmire steel supply". */
export function normalizeVendor(name        )         {
  const words = name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  while (words.length > 1 && VENDOR_SUFFIX.has(words[words.length - 1])) words.pop();
  while (words.length > 1 && words[0] === "the") words.shift();
  return words.join(" ");
}

/** True when b can be made from a by one substitution, insertion, deletion, or swap of two neighbours. */
export function oneEditApart(a        , b        )          {
  if (a === b) return false;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (la === lb) {
    const diff           = [];
    for (let i = 0; i < la; i++) if (a[i] !== b[i]) { diff.push(i); if (diff.length > 2) return false; }
    if (diff.length === 1) return true;
    return diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]];
  }
  const [s, l] = la < lb ? [a, b] : [b, a];
  let i = 0, j = 0, skipped = false;
  while (i < s.length && j < l.length) {
    if (s[i] === l[j]) { i++; j++; continue; }
    if (skipped) return false;
    skipped = true; j++;
  }
  return true;
}

export function daysBetween(a        , b        )         {
  return Math.round(Math.abs(Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 86_400_000);
}

const sameAmount = (a      , b      , o         ) => Math.abs(a.amountCents - b.amountCents) <= o.amountToleranceCents;
const isMonthlyGap = (d        ) => d >= 26 && d <= 35;

                                                   

function classifyPair(x      , y      , o         )              {
  const sameRecord = x.vendor.trim().toLowerCase() === y.vendor.trim().toLowerCase();
  const sameVendor = sameRecord || normalizeVendor(x.vendor) === normalizeVendor(y.vendor);
  const rx = normalizeReference(x.reference), ry = normalizeReference(y.reference);
  const amt = sameAmount(x, y, o);
  if (!sameVendor) return null;
  if (rx && rx === ry) {
    if (!sameRecord) return amt ? "two-records" : null;
    if (!amt) return "revised";
    return x.reference.trim().toUpperCase() === y.reference.trim().toUpperCase() ? "exact" : "reformatted";
  }
  if (!amt) return null;
  if (rx.length >= 4 && oneEditApart(rx, ry)) return sameRecord ? "one-char" : "two-records";
  const gap = daysBetween(x.date, y.date);
  if (!sameRecord) return gap <= o.sameAmountDays ? "two-records" : null;
  if (gap <= o.sameAmountDays) return "same-amount";
  if (isMonthlyGap(gap)) return "recurring";
  return null;
}

const money = (c        ) => "$" + (c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function explain(kind      , bills        , paidTwice         )                                               {
  const [a, b] = bills;
  const refs = [...new Set(bills.map((x) => x.reference.trim()))].join(", ");
  const vendors = [...new Set(bills.map((x) => x.vendor.trim()))];
  let why = "", next = "", hold = true;
  switch (kind) {
    case "exact":
      why = `${bills.length} bills from ${vendors[0]} with reference ${a.reference.trim()} for ${money(a.amountCents)}. The same invoice was entered more than once.`;
      next = "Hold the later copy. Confirm against the source invoice, then void the duplicate.";
      break;
    case "reformatted":
      why = `References ${refs} are the same number once spaces, punctuation, prefixes and leading zeroes are removed, and the amount is the same.`;
      next = "Hold the later copy. Compare the lines and the PO before deciding, and keep both original references on file.";
      break;
    case "two-records":
      why = `Vendor records ${vendors.map((v) => `“${v}”`).join(" and ")} look like the same supplier, and the bills match on ${normalizeReference(a.reference) === normalizeReference(b.reference) ? "reference and amount" : "amount and date"}.`;
      next = "Hold the later copy and send the pair to the vendor master owner as well as AP, so the duplicate record gets merged or blocked.";
      break;
    case "one-char":
      why = `References ${refs} differ by one character, a common keying or scanning error, and the amount is the same.`;
      next = "Hold the later copy. Open both source invoices: if they are the same document, void one.";
      break;
    case "revised":
      why = `Reference ${a.reference.trim()} appears with different amounts (${bills.map((x) => money(x.amountCents)).join(" and ")}). This is usually a revised invoice.`;
      next = "Pay only the revision, and only after the original is credited or voided.";
      break;
    case "same-amount":
      why = `${vendors[0]} billed ${money(a.amountCents)} under different references ${daysBetween(a.date, bills[bills.length - 1].date)} days apart. A resent bill sometimes gets a new number.`;
      next = "Compare the lines, delivery tickets and PO. If both are valid, record why before releasing the second.";
      break;
    case "recurring":
      why = `${vendors[0]} bills ${money(a.amountCents)} about once a month under different references. That looks like rent, a lease or a retainer.`;
      next = "Allow with evidence: note the service period or contract schedule for each bill.";
      hold = false;
      break;
  }
  if (paidTwice) next = `Already paid more than once. Ask ${vendors[0]} for a refund, or agree in writing to offset it against the next bill. ` + next.replace(/^Hold the later copy\. /, "");
  return { why, next, hold };
}

export function findDuplicates(bills        , opts                   = {})         {
  const o = { ...DEFAULTS, ...opts };
  const edges         = [];
  for (let i = 0; i < bills.length; i++)
    for (let j = i + 1; j < bills.length; j++) {
      const k = classifyPair(bills[i], bills[j], o);
      if (k) edges.push({ a: i, b: j, kind: k });
    }
  // A recurring edge is only recurring if it does not also tie into a stronger match; group by strongest kind first.
  const parent = bills.map((_, i) => i);
  const find = (x        )         => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const kindOf = new Map              ();
  for (const kind of KIND_ORDER)
    for (const e of edges.filter((e) => e.kind === kind)) {
      const ra = find(e.a), rb = find(e.b);
      if (ra === rb) continue;
      // keep recurring series apart from real duplicate groups
      const ka = kindOf.get(ra), kb = kindOf.get(rb);
      if (kind === "recurring" && ((ka && ka !== "recurring") || (kb && kb !== "recurring"))) continue;
      parent[rb] = ra;
      const best = [ka, kb, kind].filter(Boolean).sort((x, y) => KIND_ORDER.indexOf(x ) - KIND_ORDER.indexOf(y ))[0] ;
      kindOf.set(ra, best);
    }
  const byRoot = new Map                ();
  bills.forEach((b, i) => { const r = find(i); if (kindOf.has(r)) byRoot.set(r, [...(byRoot.get(r) ?? []), b]); });
  const groups          = [];
  for (const [root, members] of byRoot) {
    const sorted = [...members].sort((x, y) => x.date.localeCompare(y.date) || x.row - y.row);
    const kind = kindOf.get(root) ;
    const paid = sorted.filter((b) => b.status === "paid");
    const paidTwice = kind !== "recurring" && kind !== "revised" && paid.length >= 2;
    const { why, next, hold } = explain(kind, sorted, paidTwice);
    const extra = kind === "revised" ? Math.min(...sorted.map((b) => b.amountCents)) : sorted.slice(1).reduce((s, b) => s + b.amountCents, 0);
    groups.push({ kind, bills: sorted, hold, paidTwice, atRiskCents: hold ? extra : 0, why, next });
  }
  groups.sort((x, y) => Number(y.paidTwice) - Number(x.paidTwice) || KIND_ORDER.indexOf(x.kind) - KIND_ORDER.indexOf(y.kind) || y.atRiskCents - x.atRiskCents);
  const held = groups.filter((g) => g.hold);
  return {
    groups,
    billCount: bills.length,
    holdCount: held.reduce((s, g) => s + g.bills.length - 1, 0),
    atRiskCents: held.filter((g) => !g.paidTwice).reduce((s, g) => s + g.atRiskCents, 0),
    paidTwiceCents: held.filter((g) => g.paidTwice).reduce((s, g) => s + g.atRiskCents, 0),
    recurringCount: groups.filter((g) => g.kind === "recurring").length,
  };
}

// ---------- input parsing ----------

const HEADER_ALIASES                                                                     = {
  vendor: "vendor", supplier: "vendor", payee: "vendor", "vendor name": "vendor", "supplier name": "vendor",
  reference: "reference", "invoice number": "reference", "invoice no": "reference", "invoice #": "reference", invoice: "reference", "bill number": "reference", "ref": "reference",
  date: "date", "invoice date": "date", "bill date": "date",
  amount: "amount", total: "amount", "invoice total": "amount", "amount due": "amount",
  status: "status", "payment status": "status",
};

/** Which register field a header cell names, or null. */
export function headerField(cell        )                {
  return HEADER_ALIASES[cell.trim().toLowerCase().replace(/\s+/g, " ")] ?? null;
}

/** Split pasted spreadsheet or CSV text into cells. Handles tabs, commas and quoted fields. */
export function splitRows(text        )             {
  const delim = text.includes("\t") ? "\t" : ",";
  const rows             = [];
  let row           = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"' && cell === "") q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows.map((r) => r.map((x) => x.trim()));
}

export function parseAmount(s        )                {
  const neg = /^\(.*\)$/.test(s.trim()) || s.trim().startsWith("-");
  const n = s.replace(/[^0-9.]/g, "");
  if (!n || !/^\d*\.?\d*$/.test(n)) return null;
  const v = Math.round(parseFloat(n) * 100);
  return Number.isFinite(v) ? (neg ? -v : v) : null;
}

export function parseDate(s        )                {
  const t = s.trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let y        , mo        , d        ;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) [mo, d, y] = [+m[1], +m[2], +m[3] < 100 ? 2000 + +m[3] : +m[3]];
  else {
    const p = Date.parse(t);
    if (Number.isNaN(p)) return null;
    const dt = new Date(p);
    [y, mo, d] = [dt.getFullYear(), dt.getMonth() + 1, dt.getDate()];
  }
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

export function parseStatus(s        )         {
  const t = s.trim().toLowerCase();
  if (!t) return "";
  if (/paid|cleared|settled/.test(t) && !/unpaid|not paid/.test(t)) return "paid";
  if (/sched|batch|pending|approved/.test(t)) return "scheduled";
  return "open";
}

                                                                                              
                                                                                      

/** Rows in the order Vendor, Reference, Date, Amount, [Status], with or without a header row. */
export function parseRegister(rows            , detectHeader = true)              {
  const errors           = [];
  let order                    = ["vendor", "reference", "date", "amount", "status"];
  let start = 0;
  if (detectHeader && rows.length && rows[0].some((c) => HEADER_ALIASES[c.toLowerCase().replace(/\s+/g, " ")])) {
    order = rows[0].map((c) => HEADER_ALIASES[c.toLowerCase().replace(/\s+/g, " ")] ?? null);
    start = 1;
    for (const need of ["vendor", "reference", "date", "amount"]) if (!order.includes(need)) errors.push(`The header row has no ${need} column.`);
    if (errors.length) return { bills: [], errors, fields: [] };
  }
  const bills         = [];
  const fields               = [];
  rows.slice(start).forEach((r, i) => {
    if (r.every((c) => !c.trim())) return;
    const rec                         = {};
    order.forEach((k, j) => { if (k) rec[k] = r[j] ?? ""; });
    const n = start + i + 1;
    const amountCents = parseAmount(rec.amount ?? "");
    const date = parseDate(rec.date ?? "");
    const bad = (field                     , msg        ) => { errors.push(`Row ${n}: ${msg}`); fields.push({ row: n, field }); };
    if (!rec.vendor) bad("vendor", "vendor is blank.");
    if (!rec.reference) bad("reference", "invoice reference is blank.");
    if (date === null) bad("date", rec.date ? `“${rec.date}” is not a date. Use 2026-11-04 or 11/04/2026.` : "invoice date is blank.");
    if (amountCents === null) bad("amount", rec.amount ? `“${rec.amount}” is not an amount.` : "amount is blank.");
    if (rec.vendor && rec.reference && date && amountCents !== null)
      bills.push({ row: n, vendor: rec.vendor, reference: rec.reference, date, amountCents, status: parseStatus(rec.status ?? "") });
  });
  return { bills, errors, fields };
}

export { money };
