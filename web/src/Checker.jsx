import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import { findDuplicates, parseRegister, splitRows, headerField, money, KIND_LABEL } from "@engine/duplicates.ts";
import { EXAMPLE } from "@engine/example.ts";
import { Money, Reveal, easeOut, Arrow } from "./motion.jsx";

const COLS = ["vendor", "reference", "date", "amount", "status"];
const HEAD = ["Vendor record", "Invoice no.", "Invoice date", "Amount", "Status"];
const MAX_BILLS = 5000;
let uid = 0;

function fromText(text) {
  const cells = splitRows(text);
  if (!cells.length) return [];
  const map = cells[0].map(headerField);
  const hasHeader = map.some(Boolean);
  const idx = COLS.map((k, i) => (hasHeader ? map.indexOf(k) : i));
  return cells.slice(hasHeader ? 1 : 0).map((r) => ({ id: ++uid, ...Object.fromEntries(COLS.map((k, i) => [k, idx[i] >= 0 ? r[idx[i]] ?? "" : ""])) }));
}

function tone(g) {
  if (g.paidTwice) return { bar: "bg-coral", text: "text-coral-600", label: "Paid twice", soft: "bg-[#fdf0ee]" };
  if (g.hold) return { bar: "bg-amber", text: "text-amber-ink", label: KIND_LABEL[g.kind], soft: "bg-[#fbf5e8]" };
  return { bar: "bg-teal", text: "text-teal", label: KIND_LABEL[g.kind], soft: "bg-[#eef6f2]" };
}

function Field({ label, children }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-[10px] bg-white px-3.5 py-2.5 text-[13.5px] ring-1 ring-[var(--line-light)] sm:justify-start">
      <span className="text-slate">{label}</span>{children}
    </label>
  );
}

export default function Checker() {
  const [rows, setRows] = useState(() => fromText(EXAMPLE));
  const [days, setDays] = useState("7");
  const [tol, setTol] = useState("0.00");
  const [scope, setScope] = useState("all");
  const [hover, setHover] = useState(null);
  const [paste, setPaste] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteMsg, setPasteMsg] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [open, setOpen] = useState(0);
  const tableRef = useRef(null);

  const out = useMemo(() => {
    const d = parseInt(days.trim() || "0", 10);
    const t = Math.round(parseFloat((tol || "0").replace(/[$,]/g, "")) * 100);
    const parsed = parseRegister(rows.map((r) => COLS.map((k) => r[k].trim())), false);
    const errors = [...parsed.errors];
    if (!(Number.isFinite(d) && d >= 0)) errors.unshift("Days apart must be a whole number, 0 or more.");
    if (!(Number.isFinite(t) && t >= 0)) errors.unshift("Amount tolerance must be a dollar amount, 0 or more.");
    if (rows.length > MAX_BILLS) errors.unshift(`Check up to ${MAX_BILLS.toLocaleString()} bills at a time.`);
    const bills = scope === "unpaid" ? parsed.bills.filter((b) => b.status !== "paid") : parsed.bills;
    const r = bills.length >= 2 ? findDuplicates(bills, { sameAmountDays: Number.isFinite(d) && d >= 0 ? d : 7, amountToleranceCents: Number.isFinite(t) && t >= 0 ? t : 0 }) : { groups: [], billCount: bills.length, holdCount: 0, atRiskCents: 0, paidTwiceCents: 0, recurringCount: 0 };
    const bad = new Set(parsed.fields.map((f) => `${f.row - 1}:${f.field}`));
    const rowGroup = new Map();
    r.groups.forEach((g, gi) => g.bills.forEach((b) => rowGroup.set(b.row - 1, gi)));
    return { r, errors, bad, rowGroup, settings: `Same amount within ${d} days; amount tolerance ${money(Number.isFinite(t) ? t : 0)}; compared ${scope === "unpaid" ? "open and scheduled bills" : "open, scheduled and paid bills"}` };
  }, [rows, days, tol, scope]);

  const { r } = out;
  const held = r.groups.filter((g) => g.hold);
  const edit = (id, k, v) => setRows((rs) => rs.map((x) => (x.id === id ? { ...x, [k]: v } : x)));
  const remove = (id) => setRows((rs) => rs.filter((x) => x.id !== id));
  const add = () => setRows((rs) => [...rs, { id: ++uid, vendor: "", reference: "", date: "", amount: "", status: "" }]);
  const usePaste = () => {
    const next = fromText(pasteText);
    if (!next.length) { setPasteMsg("No rows found. Paste at least one row, with or without a header."); return; }
    setRows(next); setPasteMsg(""); setPaste(false); setPasteText("");
  };
  const csv = () => {
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [["Group", "Result", "Row", "Vendor", "Invoice number", "Invoice date", "Amount", "Status", "Hold", "Why", "Next step"].map(q).join(",")];
    r.groups.forEach((g, i) => g.bills.forEach((b, j) => lines.push([i + 1, g.paidTwice ? "Paid twice" : KIND_LABEL[g.kind], b.row, b.vendor, b.reference, b.date, (b.amountCents / 100).toFixed(2), b.status, g.hold ? (j === 0 ? "Keep" : "Hold") : "Allow", g.why, g.next].map(q).join(","))));
    lines.push("", q("Settings") + "," + q(out.settings));
    const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "duplicate-invoice-check.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const focusGroup = (gi) => {
    const first = r.groups[gi]?.bills[0]?.row;
    if (first && tableRef.current) {
      const el = tableRef.current.querySelector(`[data-row="${first - 1}"]`);
      if (el) tableRef.current.scrollTo({ top: el.offsetTop - 44, behavior: "smooth" });
    }
  };

  const headline = r.paidTwiceCents ? "Recover one payment. Hold the rest." : r.holdCount ? `Hold ${r.holdCount} bill${r.holdCount === 1 ? "" : "s"} before the run.` : "Nothing to hold.";

  return (
    <section id="check" className="relative bg-paper px-5 pb-20 pt-20 sm:px-8 sm:pb-28 sm:pt-28">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-end">
          <Reveal>
            <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-slate">Check a register</p>
            <h2 className="mt-4 text-[clamp(40px,5.4vw,76px)] leading-[0.98] tracking-[-0.05em]">
              <span className="block font-bold">Edit any cell.</span>
              <span className="block font-light">The answer moves with it.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div aria-live="polite">
              <p className="text-[22px] font-semibold tracking-[-0.02em] sm:text-[26px]">{headline}</p>
              <p className="mt-2 max-w-[560px] text-[16px] leading-[1.5] text-slate sm:text-[17px]">
                {held.length ? <>
                  <Money cents={r.atRiskCents} className="font-semibold text-ink" /> would go out twice on the next run if nothing is held
                  {r.paidTwiceCents ? <>, and <Money cents={r.paidTwiceCents} className="font-semibold text-coral-600" /> has already been paid twice</> : null}. {r.billCount} bills checked, {held.length} group{held.length === 1 ? "" : "s"} to look at.
                </> : <>None of the {r.billCount} bills looks like a copy of another.{r.recurringCount ? " Recurring bills are listed for the record." : ""}</>}
              </p>
            </div>
          </Reveal>
        </div>

        {/* settings */}
        <Reveal delay={0.05} className="mt-10 flex flex-wrap gap-2.5">
          <Field label="Same amount within">
            <span className="flex items-center gap-1.5"><input value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" className="w-12 rounded-[6px] bg-c100 px-2 py-1 text-center font-mono outline-0 focus:ring-1 focus:ring-ink" aria-label="Days apart" /><span className="text-slate">days</span></span>
          </Field>
          <Field label="Amount tolerance">
            <span className="flex items-center gap-1 font-mono"><span className="text-slate">$</span><input value={tol} onChange={(e) => setTol(e.target.value)} inputMode="decimal" className="w-16 rounded-[6px] bg-c100 px-2 py-1 text-right outline-0 focus:ring-1 focus:ring-ink" aria-label="Amount tolerance in dollars" /></span>
          </Field>
          <Field label="Compare">
            <select value={scope} onChange={(e) => setScope(e.target.value)} className="rounded-[6px] bg-c100 px-2 py-1 font-medium outline-0 focus:ring-1 focus:ring-ink" aria-label="Which bills to compare">
              <option value="all">open, scheduled and paid</option>
              <option value="unpaid">open and scheduled only</option>
            </select>
          </Field>
        </Reveal>

        <AnimatePresence>
          {out.errors.length > 0 && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="mt-4 rounded-[12px] border border-coral/30 bg-[#fdf0ee] px-4 py-3 text-[14px] text-coral-600">
                <p className="font-medium">{out.errors.length} thing{out.errors.length === 1 ? "" : "s"} to fix. The result below leaves those rows out.</p>
                <ul className="mt-1 list-disc pl-5">{out.errors.slice(0, 5).map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.32fr_1fr] lg:items-start">
          {/* register: dark, like their overnight-run queue */}
          <Reveal className="order-2 lg:sticky lg:top-24 lg:order-1">
            <div className="overflow-hidden rounded-[16px] bg-ink text-paper shadow-[0_40px_80px_-40px_rgba(15,15,15,.6)]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--line-dark)] px-4 py-3 text-[13px] sm:px-5">
                <span className="font-medium">Bill register</span>
                <span className="font-mono text-white/50">{rows.length} bills</span>
                <span className="text-white/40">Illustrative example</span>
                <span className="ml-auto flex items-center gap-2 text-white/70"><span className="h-1.5 w-1.5 rounded-full bg-teal" />Nothing leaves this page</span>
              </div>

              {/* desktop/tablet table */}
              <div ref={tableRef} data-lenis-prevent className="thin-scroll relative hidden max-h-[600px] overflow-auto sm:block">
                <table className="w-full min-w-[640px] border-collapse text-[13.5px]">
                  <thead className="sticky top-0 z-10 bg-ink">
                    <tr className="text-left font-mono text-[11px] uppercase tracking-[0.06em] text-white/45">
                      <th className="w-1 p-0" />{HEAD.map((h, j) => <th key={h} className={`px-2.5 py-2.5 font-normal ${j === 3 ? "text-right" : ""}`}>{h}</th>)}<th className="w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => {
                      const gi = out.rowGroup.get(i);
                      const g = gi !== undefined ? r.groups[gi] : null;
                      const t = g ? tone(g) : null;
                      const lit = hover !== null && gi === hover;
                      return (
                        <tr key={row.id} data-row={i} className={`border-t border-[var(--line-dark)] transition-colors duration-300 ${lit ? "bg-white/[.08]" : hover !== null ? "opacity-60" : ""}`}>
                          <td className="w-1 p-0"><span className={`block h-[38px] w-[3px] rounded-r ${t ? t.bar : "bg-transparent"}`} /></td>
                          {COLS.map((k) => (
                            <td key={k} className={`px-1 py-0.5 ${k === "amount" ? "text-right" : ""} ${k === "reference" || k === "amount" || k === "date" ? "font-mono text-[13px]" : ""} ${k === "vendor" ? "min-w-[190px]" : ""}`}>
                              <input className={`cell ${k === "amount" ? "text-right" : ""}`} value={row[k]} onChange={(e) => edit(row.id, k, e.target.value)}
                                aria-invalid={out.bad.has(`${i}:${k}`) || undefined} aria-label={`Bill ${i + 1}, ${HEAD[COLS.indexOf(k)].toLowerCase()}`} inputMode={k === "amount" ? "decimal" : undefined} />
                            </td>
                          ))}
                          <td className="pr-2"><button type="button" onClick={() => remove(row.id)} aria-label={`Remove bill ${i + 1}`} className="grid h-7 w-7 place-items-center rounded-full text-white/35 transition hover:bg-white/10 hover:text-white">×</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* phone: bills as cards, behind one toggle */}
              <div className="sm:hidden">
                <button type="button" onClick={() => setEditOpen((v) => !v)} aria-expanded={editOpen} className="flex w-full items-center justify-between px-4 py-4 text-left text-[15px]">
                  <span>Edit the {rows.length} bills</span><motion.span animate={{ rotate: editOpen ? 90 : 0 }} className="text-white/60"><Arrow className="h-4 w-4" /></motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {editOpen && (
                    <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.5, ease: easeOut }} className="overflow-hidden">
                      <div className="grid gap-2.5 px-3 pb-3 text-ink">
                        {rows.map((row, i) => {
                          const gi = out.rowGroup.get(i);
                          const t = gi !== undefined ? tone(r.groups[gi]) : null;
                          const inp = (k, extra = "") => <input className={`mcell ${extra}`} value={row[k]} placeholder={HEAD[COLS.indexOf(k)]} onChange={(e) => edit(row.id, k, e.target.value)} aria-invalid={out.bad.has(`${i}:${k}`) || undefined} aria-label={`Bill ${i + 1}, ${HEAD[COLS.indexOf(k)].toLowerCase()}`} inputMode={k === "amount" ? "decimal" : undefined} />;
                          return (
                            <div key={row.id} className="relative rounded-[12px] bg-paper p-3 pl-4">
                              <span className={`absolute inset-y-3 left-0 w-[3px] rounded-r ${t ? t.bar : "bg-transparent"}`} />
                              <div className="flex items-center justify-between font-mono text-[11px] text-slate"><span>Bill {i + 1}{t ? ` · ${t.label}` : ""}</span><button type="button" onClick={() => remove(row.id)} className="px-2 py-1 text-[13px]" aria-label={`Remove bill ${i + 1}`}>Remove</button></div>
                              <div className="mt-1.5 grid gap-2 text-[14px]">
                                {inp("vendor")}
                                <div className="grid grid-cols-2 gap-2 font-mono text-[13px]">{inp("reference")}{inp("amount", "text-right")}</div>
                                <div className="grid grid-cols-2 gap-2 text-[13px]">{inp("date", "font-mono")}{inp("status")}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence initial={false}>
                {paste && (
                  <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.5, ease: easeOut }} className="overflow-hidden border-t border-[var(--line-dark)]">
                    <div className="p-4 sm:p-5">
                      <label htmlFor="paste" className="text-[13.5px] text-white/75">Paste rows from Excel, Google Sheets or a CSV export. A header row is optional; without one the order is vendor, invoice number, date, amount, status.</label>
                      <textarea id="paste" data-lenis-prevent value={pasteText} onChange={(e) => setPasteText(e.target.value)} rows={6} className="thin-scroll mt-3 w-full rounded-[10px] bg-white/[.06] p-3 font-mono text-[12.5px] text-paper outline-0 ring-1 ring-white/15 focus:ring-white/40" placeholder={"Vendor\tInvoice number\tInvoice date\tAmount\tStatus"} />
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <button type="button" onClick={usePaste} className="rounded-full bg-paper px-4 py-2 text-[13.5px] font-medium text-ink transition hover:scale-[1.03]">Check these rows</button>
                        {pasteMsg && <span className="text-[13px] text-[#f97468]">{pasteMsg}</span>}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-wrap gap-1 border-t border-[var(--line-dark)] px-2.5 py-2.5 text-[13.5px] sm:px-3.5">
                {[["Add a bill", add], [paste ? "Close paste" : "Paste a register", () => setPaste((v) => !v)], ["Reset example", () => setRows(fromText(EXAMPLE))], ["Clear", () => setRows([])]].map(([l, fn]) => (
                  <button key={l} type="button" onClick={fn} className="rounded-full px-3 py-1.5 text-white/75 transition hover:bg-white/10 hover:text-white">{l}</button>
                ))}
              </div>
            </div>
          </Reveal>

          {/* results */}
          <div className="order-1 lg:order-2">
            <motion.ul layout className="grid gap-3" onMouseLeave={() => setHover(null)}>
              <AnimatePresence initial={false} mode="popLayout">
                {r.groups.map((g, gi) => {
                  const t = tone(g);
                  const vendors = [...new Set(g.bills.map((b) => b.vendor.trim()))];
                  const key = g.kind + ":" + g.bills.map((b) => b.row).join(",");
                  return (
                    <motion.li key={key} layout initial={{ opacity: 0, y: 18, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
                      transition={{ duration: 0.6, ease: easeOut }}
                      onMouseEnter={() => setHover(gi)} onFocus={() => setHover(gi)} onClick={() => { setOpen(open === gi ? -1 : gi); focusGroup(gi); }} tabIndex={0} aria-expanded={open === gi}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(open === gi ? -1 : gi); focusGroup(gi); } }}
                      className={`group relative cursor-pointer overflow-hidden rounded-[14px] bg-white p-4 ring-1 ring-[var(--line-light)] transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_40px_-28px_rgba(15,15,15,.45)] sm:p-5 ${hover === gi ? "ring-ink/30" : ""}`}>
                      <span className={`absolute inset-y-0 left-0 w-[3px] ${t.bar}`} />
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className={`text-[12.5px] font-medium ${t.text}`}><span className="mr-2 font-mono text-slate">{String(gi + 1).padStart(2, "0")}</span>{t.label}</p>
                          <p className="mt-1 truncate text-[17px] font-semibold tracking-[-0.02em]">{vendors.join(" / ")}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-[15px] font-medium tnum">{g.atRiskCents ? money(g.atRiskCents) : "—"}</p>
                          <p className="text-[12px] text-slate">{g.paidTwice ? "paid twice" : g.hold ? "at risk" : "allowed"}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[12px]">
                        {g.bills.map((b) => <span key={b.row} className={`rounded-[6px] px-2 py-1 ${t.soft}`}>row {b.row} · {b.reference} · {b.date.slice(5)}{b.status ? ` · ${b.status}` : ""}</span>)}
                      </div>
                      <AnimatePresence initial={false}>
                        {open === gi && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: easeOut }} className="overflow-hidden">
                            <p className="pt-3 text-[14px] leading-[1.5] text-slate">{g.why}</p>
                            <p className="mt-2 flex gap-2 text-[14px] leading-[1.45] text-ink"><Arrow className="mt-[3px] h-3.5 w-3.5 shrink-0" />{g.next}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      {open !== gi && <p className="mt-2.5 text-[12.5px] text-slate transition-colors group-hover:text-ink">Why, and what to do <span aria-hidden>+</span></p>}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </motion.ul>
            {r.groups.length === 0 && <p className="rounded-[14px] bg-white p-5 text-[15px] text-slate ring-1 ring-[var(--line-light)]">No bill in this register looks like a copy of another. Change a reference or an amount to watch the checks react.</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" onClick={csv} disabled={!r.groups.length} className="rounded-full bg-ink px-5 py-2.5 text-[14px] font-medium text-paper transition hover:scale-[1.03] active:scale-[.98] disabled:opacity-40">Download the hold list (CSV)</button>
              <span className="text-[13px] text-slate">Keep the first copy, hold the rest. Click a group to see its rows.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
