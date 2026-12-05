// Hero stories: the real results the engine returns for the example register.
export const STORIES = [
  { vendor: "Delmar Drywall", full: "Delmar Drywall", a: "PA-07", b: "PA-07", kind: "Entered twice", amount: "$86,250.00", status: "Held before the 6:00 AM run", tone: "amber", time: "2:14 AM" },
  { vendor: "Pelmire Steel", full: "Pelmire Steel Supply, Inc.", a: "INV-1042", b: "INV 1042", kind: "Same bill, second vendor record", amount: "$18,420.00", status: "Held before the 6:00 AM run", tone: "amber", time: "2:15 AM" },
  { vendor: "Keller Electric", full: "Keller Electric", a: "77812", b: "77821", kind: "One keystroke apart", amount: "$2,315.40", status: "Held before the 6:00 AM run", tone: "amber", time: "2:15 AM" },
  { vendor: "Northgate Concrete", full: "Northgate Concrete", a: "INV-00451", b: "inv451", kind: "Both copies already paid", amount: "$12,960.00", status: "Refund or credit requested", tone: "coral", time: "2:16 AM" },
];

// Their own film, in the order of their month-end night.
export const FILM = [
  { src: "s1", time: "5:42 PM", line: "Month-end. The tray is full.", pos: "47% 45%" },
  { src: "s2", time: "11:03 PM", line: "The AP agent starts matching.", pos: "82% 55%" },
  { src: "s3", time: "2:30 AM", line: "212 invoices matched to POs.", pos: "37% 40%" },
  { src: "s5", time: "6:04 AM", line: "Bank reconciled, nothing open.", pos: "64% 85%" },
  { src: "s4", time: "6:48 AM", line: "Signed lien waiver comes back.", pos: "44% 55%" },
  { src: "s7", time: "8:58 AM", line: "Queue clear.", pos: "57% 50%" },
];

export const PATTERNS = [
  { k: "exact", n: "01", label: "Entered twice", a: "PA-07", b: "PA-07", how: "Same vendor record, same number, same amount.", hold: true },
  { k: "reformatted", n: "02", label: "Same number, keyed differently", a: "INV-00451", b: "inv451", na: "451", nb: "451", how: "Prefixes, spaces, punctuation and leading zeroes come off before comparing.", hold: true },
  { k: "two-records", n: "03", label: "Same bill, two vendor records", a: "Pelmire Steel Supply", b: "Pelmire Steel Supply, Inc.", na: "pelmire steel supply", nb: "pelmire steel supply", how: "Inc., LLC, Co. and punctuation are ignored when vendor names are compared.", hold: true },
  { k: "one-char", n: "04", label: "One keystroke apart", a: "77812", b: "77821", how: "Two swapped digits, or one wrong, with the same vendor and amount.", hold: true },
  { k: "revised", n: "05", label: "Revised bill, original still open", a: "5530 · $9,870.00", b: "5530 · $9,780.00", how: "Same number, new amount. Pay the revision, void the original.", hold: true },
  { k: "same-amount", n: "06", label: "Resent under a new number", a: "SF-3310 · Nov 4", b: "SF-3342 · Nov 7", how: "Same vendor and amount within the days you set.", hold: true },
  { k: "recurring", n: "07", label: "Rent, lease or retainer", a: "HR-2231 · Oct 1", b: "HR-2254 · Nov 1", how: "Same amount about a month apart is allowed, with the reason written down.", hold: false },
];
