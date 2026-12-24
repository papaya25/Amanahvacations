/* Accounting building blocks shared by the admin (server + client):
   partners & affiliates, phone → country, and the per-service profit math.
   Plain module — no server-only imports. */

/* ── Partners & affiliates (site_content "partners", private) ─────────── */

export type Partner = {
  id: string; // stable key; also the ?ref= code stamped on orders.referrer
  name: string;
  code: string; // what the partner shares: amanahvacations.com/?ref=<code>
  affiliate: boolean; // sends us clients → earns commission
  provider: boolean; // performs services for us → we owe them our cost
  aliases: string; // comma-separated other spellings ("JF Tours, Riviera Tours")
  /** Commission on tours / packages / parks: pct, or pctGroup from groupFrom people. */
  commissionPct: number;
  commissionPctGroup: number;
  commissionGroupFrom: number;
  /** What WE charge this partner per airport transfer (0 = not a transfer client). */
  transferSmall: number;
  transferLarge: number;
  transferLargeFrom: number; // people
  /** What this PROVIDER charges us per airport transfer, by group size ("2": 1000…).
      A size with no price uses the cost table. */
  transferCosts?: Record<string, number>;
  /** Most people this provider can take in one transfer (0 = no limit). */
  maxPeople?: number;
  /** Balance carried over from before the system (+ = they owe us). */
  openingBalance: number;
  openingDate: string; // services/payments before this date are already in the opening balance
  contact: string;
  notes: string;
};

export const BLANK_PARTNER: Omit<Partner, "id" | "name"> = {
  code: "", affiliate: false, provider: true, aliases: "",
  commissionPct: 0, commissionPctGroup: 0, commissionGroupFrom: 3,
  transferSmall: 0, transferLarge: 0, transferLargeFrom: 4, transferCosts: {}, maxPeople: 0,
  openingBalance: 0, openingDate: "", contact: "", notes: "",
};

export const DEFAULT_PARTNERS: Partner[] = [
  {
    ...BLANK_PARTNER, id: "tutcasa", name: "TutCasa", code: "tutcasa", affiliate: true, provider: false,
    commissionPct: 5, commissionPctGroup: 10, commissionGroupFrom: 3,
    transferSmall: 1300, transferLarge: 1500, transferLargeFrom: 4,
  },
  { ...BLANK_PARTNER, id: "moussa", name: "Moussa" },
  { ...BLANK_PARTNER, id: "jf", name: "JF", aliases: "JF Tours, Riviera Tours" },
  { ...BLANK_PARTNER, id: "azul-riviera", name: "Azul Riviera" },
];

/** Where a client came from (besides partners, which are added to the list). */
export const SOURCES = ["Website", "WhatsApp / direct", "Mosque", "Connections", "Other"];

export const PAYMENT_METHODS = ["Cash", "Card", "Stripe", "PayPal", "Wise", "Bank transfer", "Other"];

const norm = (s: string) => s.toLowerCase().replace(/\btours?\b/g, "").replace(/[^a-z0-9]/g, "");

/** Find the partner a free-text name refers to (name, id, code or alias). */
export function matchPartner(name: string | null | undefined, partners: Partner[]): Partner | null {
  if (!name?.trim()) return null;
  const n = norm(name);
  if (!n) return null;
  return (
    partners.find((p) =>
      [p.name, p.id, p.code, ...p.aliases.split(",")].some((a) => a.trim() && norm(a) === n)
    ) ?? null
  );
}

export function commissionPctFor(p: Partner, people: number): number {
  return people >= p.commissionGroupFrom && p.commissionPctGroup > 0 ? p.commissionPctGroup : p.commissionPct;
}

/** What we bill a partner for one airport transfer (0 = no rate set). */
export function partnerTransferRate(p: Partner, people: number): number {
  return people >= p.transferLargeFrom && p.transferLarge > 0 ? p.transferLarge : p.transferSmall;
}

/** What this provider charges us for `pax` seated people (0 = not set → cost table). */
export function providerTransferCost(p: Partner | null, pax: number): number {
  return Number(p?.transferCosts?.[String(pax)]) || 0;
}

/** Error text if this provider can't take a group this size (babies count: they still ride). */
export function providerTooSmall(p: Partner | null, people: number): string {
  return p?.maxPeople && people > p.maxPeople ? `${p.name} takes at most ${p.maxPeople} people (this transfer has ${people}).` : "";
}

/* ── Airport transfers: who takes a seat ─────────────────────────────────
   Babies (under 2) don't count toward the group size for costing. Ages are
   free text from the forms ("1", "6 months", "baby", "5"). */
export function isBabyAge(age: string): boolean {
  const a = age.trim().toLowerCase();
  if (!a) return false;
  if (/month|mes|mois|baby|bebe|bébé|infant/.test(a)) return true;
  const n = Number(a.replace(",", ".").replace(/[^0-9.]/g, ""));
  return a.replace(/[^0-9]/g, "") !== "" && n < 2;
}

export function seatPax(t: { adults: number | null; kids: number | null; kids_ages: string | null; passengers: number | null }): number {
  const babies = (t.kids_ages ?? "").split(",").filter(isBabyAge).length;
  const total = t.adults != null || t.kids != null ? (t.adults ?? 0) + (t.kids ?? 0) : (t.passengers ?? 1);
  return Math.max(1, total - babies);
}

/** Cost-table row for a transfer of `pax` seated people. */
export function transferCostId(pax: number): string {
  if (pax <= 1) return "transfer-1";
  if (pax === 2) return "transfer-2";
  if (pax === 3) return "transfer-3";
  if (pax <= 6) return "transfer-4-6";
  if (pax <= 8) return "transfer-7-8";
  return "transfer-9plus";
}

/* ── Phone → country ──────────────────────────────────────────────────── */

// +1 numbers: Canadian area codes; every other +1 is treated as USA.
const CA_AREA = new Set(
  "204 226 236 249 250 257 263 273 289 306 343 354 365 367 368 382 403 416 418 428 431 437 438 450 460 468 474 506 514 519 548 579 581 584 587 600 604 613 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905".split(" ")
);

// Longest prefix wins (checked 3 → 2 → 1 digits).
const CC: Record<string, [string, string]> = {
  "7": ["RU", "Russia"], "20": ["EG", "Egypt"], "27": ["ZA", "South Africa"], "30": ["GR", "Greece"],
  "31": ["NL", "Netherlands"], "32": ["BE", "Belgium"], "33": ["FR", "France"], "34": ["ES", "Spain"],
  "39": ["IT", "Italy"], "41": ["CH", "Switzerland"], "43": ["AT", "Austria"], "44": ["GB", "United Kingdom"],
  "45": ["DK", "Denmark"], "46": ["SE", "Sweden"], "47": ["NO", "Norway"], "48": ["PL", "Poland"],
  "49": ["DE", "Germany"], "51": ["PE", "Peru"], "52": ["MX", "Mexico"], "53": ["CU", "Cuba"],
  "54": ["AR", "Argentina"], "55": ["BR", "Brazil"], "56": ["CL", "Chile"], "57": ["CO", "Colombia"],
  "58": ["VE", "Venezuela"], "60": ["MY", "Malaysia"], "61": ["AU", "Australia"], "62": ["ID", "Indonesia"],
  "63": ["PH", "Philippines"], "64": ["NZ", "New Zealand"], "65": ["SG", "Singapore"], "66": ["TH", "Thailand"],
  "81": ["JP", "Japan"], "82": ["KR", "South Korea"], "86": ["CN", "China"], "90": ["TR", "Turkey"],
  "91": ["IN", "India"], "92": ["PK", "Pakistan"], "93": ["AF", "Afghanistan"], "94": ["LK", "Sri Lanka"],
  "98": ["IR", "Iran"], "211": ["SS", "South Sudan"], "212": ["MA", "Morocco"], "213": ["DZ", "Algeria"],
  "216": ["TN", "Tunisia"], "218": ["LY", "Libya"], "220": ["GM", "Gambia"], "221": ["SN", "Senegal"],
  "223": ["ML", "Mali"], "225": ["CI", "Ivory Coast"], "233": ["GH", "Ghana"], "234": ["NG", "Nigeria"],
  "249": ["SD", "Sudan"], "251": ["ET", "Ethiopia"], "252": ["SO", "Somalia"], "254": ["KE", "Kenya"],
  "255": ["TZ", "Tanzania"], "351": ["PT", "Portugal"], "352": ["LU", "Luxembourg"], "353": ["IE", "Ireland"],
  "355": ["AL", "Albania"], "358": ["FI", "Finland"], "380": ["UA", "Ukraine"], "387": ["BA", "Bosnia"],
  "502": ["GT", "Guatemala"], "503": ["SV", "El Salvador"], "506": ["CR", "Costa Rica"], "507": ["PA", "Panama"],
  "591": ["BO", "Bolivia"], "593": ["EC", "Ecuador"], "598": ["UY", "Uruguay"], "880": ["BD", "Bangladesh"],
  "960": ["MV", "Maldives"], "961": ["LB", "Lebanon"], "962": ["JO", "Jordan"], "963": ["SY", "Syria"],
  "964": ["IQ", "Iraq"], "965": ["KW", "Kuwait"], "966": ["SA", "Saudi Arabia"], "967": ["YE", "Yemen"],
  "968": ["OM", "Oman"], "970": ["PS", "Palestine"], "971": ["AE", "UAE"], "972": ["IL", "Israel"],
  "973": ["BH", "Bahrain"], "974": ["QA", "Qatar"], "994": ["AZ", "Azerbaijan"], "998": ["UZ", "Uzbekistan"],
};

/** Country from an international phone number ("+1 (514) …" → Canada). */
export function countryFromPhone(phone: string | null | undefined): { iso: string; name: string } | null {
  if (!phone) return null;
  const raw = phone.trim();
  let d = raw.replace(/\D/g, "");
  if (raw.startsWith("00")) d = d.slice(2);
  else if (!raw.startsWith("+")) return null; // no country code → can't tell
  if (d.startsWith("1")) {
    return CA_AREA.has(d.slice(1, 4)) ? { iso: "CA", name: "Canada" } : { iso: "US", name: "USA" };
  }
  for (const len of [3, 2, 1]) {
    const hit = CC[d.slice(0, len)];
    if (hit) return { iso: hit[0], name: hit[1] };
  }
  return null;
}

/* ── One line of the accounting log ───────────────────────────────────── */

export type ServiceType = "Airport pickup" | "Airport drop-off" | "Airport transfer" | "Tour" | "Package" | "Park" | "Stay" | "Activity" | "Other";
/** Payment id from whatever was pasted: "pi_…", "ch_…" or a dashboard link. */
export const parseStripeRef = (s: string | null | undefined) => (s ?? "").match(/\b(?:pi|ch|py)_[A-Za-z0-9]+/)?.[0] ?? "";

export const SERVICE_TYPES: ServiceType[] = ["Airport pickup", "Airport drop-off", "Airport transfer", "Tour", "Package", "Park", "Stay", "Activity", "Other"];

/** A partner's share of a booking's cost (packages are spread over suppliers);
    the rest of the cost is what Amanah paid directly. */
export type CostPart = { partner: string; what: string; cost: number };

/** Per-row overrides stored in orders.acct / tutcasa_transfers.acct. */
export type AcctOverrides = {
  source?: string;
  provider?: string;
  collectedBy?: string;
  charged?: number;
  method?: string;
  cost?: number;
  fee?: number;
  feeExact?: boolean; // fee read from Stripe (not an estimate)
  feeChecked?: boolean; // Stripe asked once, no match — keep the estimate
  net?: number; // what Stripe actually paid out
  received?: number; // what Stripe charged, in MXN at ITS exchange rate (client paid in USD)
  stripeRef?: string; // pi_… / ch_… for manual Stripe charges
  parts?: CostPart[]; // package split between suppliers
  commission?: number;
  /** Saved once the service has happened, so later changes to the cost table,
      commission % or transfer rates never rewrite the past. Typed overrides
      above still win; editing the booking clears this so it re-freezes. */
  frozen?: { on: string; cost: number; commission: number; charged: number };
  country?: string;
  note?: string;
};

export type AcctRow = {
  key: string; // "o:<order id>" | "o:<order id>#stay<n>" | "t:<transfer id>" | "e:<entry id>"
  editable: boolean;
  date: string; // YYYY-MM-DD (service date)
  name: string;
  phone: string | null;
  groupKey: string;
  groupId: string; // "CA001" — same family/group across services, numbered per country & year
  country: string;
  countryIso: string;
  people: number;
  service: ServiceType;
  description: string;
  source: string;
  affiliate: string | null;
  provider: string;
  collectedBy: string; // "Amanah" or a partner name
  charged: number;
  method: string;
  cost: number;
  fee: number;
  feeExact: boolean;
  commission: number;
  note: string;
  stripeRef: string;
  parts?: CostPart[]; // when set, these partners are owed their part (not `provider` the whole cost)
  paidOn?: string; // day the money reached us, when known (website orders) — for cash flow
  /** Stripe orders: what the client paid at OUR exchange rate (our price + 5% card
      fee). `charged` is what Stripe really charged in pesos, so charged − quoted
      = the exchange-rate gain (or loss). */
  quoted?: number;
};

/** Today in Playa del Carmen (UTC−5 all year) — "has it happened yet?". */
export function cancunToday(): string {
  return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export type RowMath = {
  gross: number; // charged − cost
  net: number; // after fees and commission
  tax: number;
  afterTax: number;
  marginBefore: number | null; // gross / charged
  marginAfterFees: number | null; // net / charged
  marginAfterTax: number | null;
};

/** Profit math for one row. Negative results are allowed (cost can exceed
    what we charged — that's a real loss, not a mistake). */
/** Tax: one rate, or a base rate + dated changes ("30% from 2027-01-01"). */
export type TaxChange = { from: string; rate: number };
export type Tax = number | { base: number; changes: TaxChange[] };
export const bookTax = (b: Pick<Book, "taxRate" | "taxChanges">): Tax => (b.taxChanges?.length ? { base: b.taxRate, changes: b.taxChanges } : b.taxRate);
/** The rate in force on a service date. */
export function taxOn(tax: Tax, date = ""): number {
  if (typeof tax === "number") return tax;
  const c = [...tax.changes].sort((a, b) => a.from.localeCompare(b.from)).filter((x) => x.from <= date).pop();
  return c ? c.rate : tax.base;
}
/** "0% until 31 Dec 2026 · 30% from 1 Jan 2027" */
export function taxLabel(tax: Tax): string {
  if (typeof tax === "number") return `${tax}%`;
  const ch = [...tax.changes].sort((a, b) => a.from.localeCompare(b.from));
  const d = (x: string) => new Date(`${x}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return [`${tax.base}% before ${d(ch[0].from)}`, ...ch.map((c) => `${c.rate}% from ${d(c.from)}`)].join(" · ");
}

export function rowMath(r: Pick<AcctRow, "charged" | "cost" | "fee" | "commission"> & { date?: string }, taxIn: Tax): RowMath {
  const taxRatePct = taxOn(taxIn, r.date);
  const gross = r.charged - r.cost;
  const net = gross - r.fee - r.commission;
  const tax = net > 0 ? Math.round((net * taxRatePct) / 100) : 0;
  const afterTax = net - tax;
  const pct = (n: number) => (r.charged > 0 ? n / r.charged : null);
  return { gross, net, tax, afterTax, marginBefore: pct(gross), marginAfterFees: pct(net), marginAfterTax: pct(afterTax) };
}

/** Estimated processor fee (MXN) incl. 16% IVA. Stripe rate verified on a
    real foreign-card charge; PayPal / Mercado Pago are published rates. */
export function estimateFee(method: string, amount: number): number {
  const rate: Record<string, [number, number]> = {
    "Credit / Debit Card": [4.1, 3], Stripe: [4.1, 3], PayPal: [3.95, 4], "Mercado Pago": [3.49, 4],
  };
  const r = rate[method];
  if (!r || amount <= 0) return 0;
  return Math.round(((amount * r[0]) / 100 + r[1]) * 1.16);
}

/** One thing that moves a partner's balance; amount + = they owe us more.
    owesUs: a client paid THEM (our share is owed to us) · weOwe: a client paid
    US for a service they did (their cost) · theyPaid / wePaid: money sent. */
export type BalanceLine = {
  date: string;
  label: string;
  amount: number;
  type: "owesUs" | "weOwe" | "theyPaid" | "wePaid";
  /** Statement heading: what they owe us · what we owe them for their work ·
      commission · money sent · a written correction. */
  section: "theyOwe" | "theirCost" | "commission" | "payment" | "adjustment";
};

/** A partner's running account: + = they owe us, − = we owe them.
    Commission they earn counts as owed to them, commission sent as paid
    (no column of its own — the Commissions tab has the detail). */
export type PartnerBalance = {
  name: string;
  partnerId: string | null;
  balance: number; // today — built from every booking and payment on record, no opening number
  lines: BalanceLine[]; // oldest first — services that HAPPENED + every payment
  upcoming: BalanceLine[]; // booked services not done yet: shown, not counted
  agreed: Close | null; // last month-end balance agreed with the partner (locks that month and before)
  drift: number; // what the records say at that close minus what was agreed (should be 0)
};

/* ── The book (site_content "accounting", private) ─────────────────────── */

/** A service that isn't an order or a transfer in the system (history
    imported from the spreadsheet, or anything sold outside the site). */
export type LedgerEntry = {
  id: string;
  date: string;
  name: string;
  group: string; // optional group code (e.g. "US003") to tie a family's services together
  phone: string;
  country: string;
  people: number;
  service: ServiceType;
  description: string;
  source: string;
  provider: string;
  collectedBy: string;
  charged: number;
  method: string;
  cost: number;
  fee: number;
  commission: number;
  note: string;
};

export type Payment = {
  id: string;
  date: string;
  partner: string;
  /** received = they paid us; made = we paid them. For an adjustment:
      made = they owe us MORE, received = we owe them MORE. */
  direction: "received" | "made";
  kind: "settlement" | "commission" | "adjustment"; // adjustment: a written correction, no money moved (note = reason)
  method: string;
  amount: number;
  note: string;
  receipt?: string; // path in the private "receipts" storage bucket
  imported?: boolean; // from the 2026 spreadsheet → already inside the opening balance
};

/** Who paid an expense out of pocket. Amanah itself, or a person Amanah then owes. */
export const PAYERS = ["Amanah", "Maher", "Moussa"] as const;
export const OWED_PEOPLE = PAYERS.filter((p) => p !== "Amanah");
export type Expense = { id: string; date: string; name: string; description: string; amount: number; usd?: number; receipt?: string; paidBy?: string };
/** Dollars for these expenses: what was really charged when the bill was in USD, else pesos at the website rate. */
export const expensesUsd = (expenses: Expense[], rate: number) => Math.round(expenses.reduce((s, e) => s + (e.usd || e.amount / rate), 0) * 100) / 100;
/** Money Amanah gave back to someone for expenses they had paid themselves. */
export type Repayment = { id: string; date: string; person: string; amount: number; note: string };
/** What Amanah owes this person: the expenses they paid, less what they were paid back (to the cent). */
export const owedTo = (expenses: Expense[], person: string, repayments: Repayment[] = []) =>
  Math.round((expenses.reduce((s, e) => s + (e.paidBy === person ? e.amount : 0), 0) - repayments.reduce((s, r) => s + (r.person === person ? r.amount : 0), 0)) * 100) / 100;

/** Month closed with a partner: both sides agreed on the balance at the end
    of `month`. That month and everything before it are locked; the next
    month starts from `balance` (+ = they owe us). */
export type Close = { id: string; partner: string; month: string; balance: number; agreedOn: string; note: string };

export type Book = { taxRate: number; taxChanges?: TaxChange[]; entries: LedgerEntry[]; payments: Payment[]; expenses: Expense[]; closes: Close[]; salaries?: Salary[]; repayments?: Repayment[] };
/** A salary written down as a NOTE only: never part of expenses, owed amounts or profit. */
export type Salary = { person: string; from: string; monthly: number }; // from = "YYYY-MM"
/** Months noted so far, counting the first month and the current one. */
export const salaryMonths = (s: Salary, today: string) =>
  Math.max(0, (Number(today.slice(0, 4)) - Number(s.from.slice(0, 4))) * 12 + Number(today.slice(5, 7)) - Number(s.from.slice(5, 7)) + 1);
export const EMPTY_BOOK: Book = { taxRate: 0, entries: [], payments: [], expenses: [], closes: [] };

/** Last day of "YYYY-MM". */
export const monthEnd = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return `${m}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, "0")}`;
};

/** The partner's latest agreed close, or null. */
export function lastClose(closes: Close[], partner: string, partners: Partner[]): Close | null {
  const id = matchPartner(partner, partners)?.id ?? norm(partner);
  const mine = closes.filter((c) => (matchPartner(c.partner, partners)?.id ?? norm(c.partner)) === id);
  return mine.sort((a, b) => b.month.localeCompare(a.month))[0] ?? null;
}

/** Is this date inside a month already agreed with the partner? */
export function isLocked(closes: Close[], partner: string, date: string, partners: Partner[]): boolean {
  const c = lastClose(closes, partner, partners);
  return !!c && date <= monthEnd(c.month);
}

const AMANAH = "amanah";

/** Who owes whom, per partner (and per un-listed provider name).
    Only services that have happened count (upcoming ones are listed apart);
    payments and adjustments count on their date. When a month was agreed
    with the partner, the agreed balance wins over what the records add up to. */
export function buildBalances(
  rows: AcctRow[],
  payments: Payment[],
  partners: Partner[],
  today = cancunToday(),
  closes: Close[] = []
): PartnerBalance[] {
  const map = new Map<string, PartnerBalance>();
  const get = (name: string) => {
    const p = matchPartner(name, partners);
    const k = p?.id ?? norm(name);
    if (!k || k === AMANAH) return null;
    if (!map.has(k)) {
      map.set(k, { name: p?.name ?? name.trim(), partnerId: p?.id ?? null, balance: 0, lines: [], upcoming: [], agreed: null, drift: 0 });
    }
    return map.get(k)!;
  };
  const add = (b: PartnerBalance, date: string, label: string, amount: number, section: BalanceLine["section"]) =>
    b.lines.push({
      date,
      label,
      amount,
      section,
      type: section === "payment" ? (amount < 0 ? "theyPaid" : "wePaid") : amount >= 0 ? "owesUs" : "weOwe",
    });
  partners.forEach((p) => get(p.name));
  for (const r of rows) {
    const who = `${r.name || "—"} · ${r.service}${r.description ? ` (${r.description})` : ""}`;
    const c = r.collectedBy ? get(r.collectedBy) : null;
    // Their own guest (TutCasa transfers, concierge services): they pay us for it.
    // Anyone else: the client paid them directly (cash, their card terminal).
    const theirGuest = !!c && !!r.source && (matchPartner(r.source, partners)?.id ?? norm(r.source)) === (c.partnerId ?? norm(c.name));
    const paidThem = theirGuest ? "their guest — they pay us" : "client paid them";
    if (r.parts?.length) {
      if (c && r.charged) add(c, r.date, `${who} — ${paidThem}`, r.charged, "theyOwe");
      for (const part of r.parts) {
        if (/^amanah/i.test(part.partner.trim())) continue; // paid by us directly — just shown on the booking
        const s = get(part.partner);
        if (s && part.cost) add(s, r.date, `${who} — their part${part.what ? `: ${part.what}` : ""}`, -part.cost, "theirCost");
      }
      continue;
    }
    const p = r.provider ? get(r.provider) : null;
    if (c && c === p) {
      // Client paid them for a service they did → they owe us our profit.
      if (r.charged || r.cost) {
        add(c, r.date, `${who} — client paid them ${fmt(r.charged)}, their cost ${fmt(r.cost)}`, r.charged - r.cost, "theyOwe");
      }
      continue;
    }
    if (c && r.charged) add(c, r.date, `${who} — ${paidThem}`, r.charged, "theyOwe");
    if (p && r.cost) add(p, r.date, `${who} — their cost (client paid ${c ? c.name : "us"})`, -r.cost, "theirCost");
  }
  for (const r of rows) {
    const a = r.affiliate && r.commission ? get(r.affiliate) : null;
    if (a) add(a, r.date, `${r.name || "—"} · ${r.service}${r.description ? ` (${r.description})` : ""} — their commission`, -r.commission, "commission");
  }
  for (const pay of payments) {
    const b = get(pay.partner);
    if (!b) continue;
    const got = pay.direction === "received";
    if (pay.kind === "adjustment") {
      add(b, pay.date, `Adjustment — ${pay.note || "no reason given"}`, got ? -pay.amount : pay.amount, "adjustment");
      continue;
    }
    const what = pay.kind === "commission" ? " (commission)" : "";
    add(b, pay.date, `${got ? "They paid us" : "We paid them"}${what}${pay.note ? ` — ${pay.note}` : ""}`, got ? -pay.amount : pay.amount, "payment");
  }
  // A service or a correction dated ahead waits for its date; only real money counts at once.
  const waits = (l: BalanceLine) => l.section !== "payment" && l.date > today;
  const sum = (ls: BalanceLine[]) => ls.reduce((s, l) => s + l.amount, 0);
  return [...map.values()].map((b) => {
    const all = b.lines.sort((x, y) => x.date.localeCompare(y.date));
    const lines = all.filter((l) => !waits(l));
    const upcoming = all.filter(waits);
    const agreed = lastClose(closes, b.name, partners);
    // Anything that changed inside an agreed month (an edited booking…) shows
    // as drift; the agreed number stays the starting point.
    const drift = agreed ? sum(lines.filter((l) => l.date <= monthEnd(agreed.month))) - agreed.balance : 0;
    return { ...b, lines, upcoming, agreed, drift, balance: settled(sum(lines) - drift) };
  });
}

const fmt = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
/** Within 1 peso (centavos, a payment typed with .50) counts as settled. */
const settled = (n: number) => (Math.abs(n) < 1.5 ? 0 : n);

/** A partner's account for one year ("2026") or month ("2026-11"):
    what was owed before it → its lines → what's owed at the end. After an
    agreed close, "before it" starts from the agreed balance. */
export function periodStatement(b: PartnerBalance, period: string) {
  if (period === "open") {
    // The open account: from the last agreed balance (or the very start) to today.
    const from = b.agreed ? monthEnd(b.agreed.month) : "";
    const lines = b.lines.filter((l) => l.date > from);
    const by = (t: BalanceLine["type"]) => lines.filter((l) => l.type === t).reduce((s, l) => s + l.amount, 0);
    const broughtForward = b.agreed ? b.agreed.balance : 0;
    return {
      broughtForward,
      owesUs: by("owesUs"),
      weOwe: -by("weOwe"),
      theyPaid: -by("theyPaid"),
      wePaid: by("wePaid"),
      carried: settled(broughtForward + lines.reduce((s, l) => s + l.amount, 0)),
      lines,
      afterClose: !!b.agreed,
    };
  }
  const start = period.length === 4 ? `${period}-01-01` : `${period}-01`;
  const lines = b.lines.filter((l) => l.date.startsWith(period));
  const sum = (t: BalanceLine["type"]) => lines.filter((l) => l.type === t).reduce((s, l) => s + l.amount, 0);
  const afterClose = !!b.agreed && start > monthEnd(b.agreed.month);
  const broughtForward = b.lines.filter((l) => l.date < start).reduce((s, l) => s + l.amount, 0) - (afterClose ? b.drift : 0);
  return {
    broughtForward,
    owesUs: sum("owesUs"),
    weOwe: -sum("weOwe"),
    theyPaid: -sum("theyPaid"),
    wePaid: sum("wePaid"),
    carried: settled(broughtForward + lines.reduce((s, l) => s + l.amount, 0)),
    lines,
    afterClose,
  };
}

/** A statement line worded for the partner who receives it. */
export function forPartner(label: string, partner: string): string {
  return label
    .replace("their guest — they pay us", `${partner}'s guest — ${partner} pays Amanah`)
    .replace("client paid them", `client paid ${partner}`)
    .replace(/their cost \(client paid us\)/, `${partner}'s cost (client paid Amanah)`)
    .replace("their cost", `${partner}'s cost`)
    .replace("their commission", `${partner}'s commission`)
    .replace("their part", `${partner}'s part`)
    .replace(/^They paid us/, `${partner} paid Amanah`)
    .replace(/^We paid them/, `Amanah paid ${partner}`);
}

/** "TutCasa pays Amanah 2,894" / "Amanah pays JF 1,200" / "Settled". */
export function whoPays(n: number, partner: string): string {
  const v = `$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
  return n > 0 ? `${partner} pays Amanah ${v}` : n < 0 ? `Amanah pays ${partner} ${v}` : "Settled — nobody owes anything";
}

/* ── What we sold: counts per category and per item, from the book ─────── */

export const SALE_CATEGORIES = ["Package", "Tour", "Park", "Transfer", "Stay", "Activity", "Other"] as const;
export type SaleCategory = (typeof SALE_CATEGORIES)[number];
export type SoldItem = { name: string; bookings: number; people: number; revenue: number; profit: number };
export type SalesSummary = Record<SaleCategory, SoldItem & { done: number; upcoming: number; items: SoldItem[] }> & {
  customers: number; // distinct clients / groups
  bookings: number;
  done: number;
  upcoming: number;
  revenue: number;
  profit: number;
};

const categoryOf = (s: ServiceType): SaleCategory =>
  s === "Airport pickup" || s === "Airport drop-off" || s === "Airport transfer" ? "Transfer" : s;

/** One booking = one client, one day, one service (rows split for partners —
    e.g. a park ticket paid partly through TutCasa — count once). Bookkeeping
    lines with no money (corrections) aren't sales. Profit uses the numbers
    saved on each booking, so later price changes never rewrite it. */
export function salesSummary(rows: AcctRow[], today: string, taxRatePct: Tax = 0): SalesSummary {
  const empty = (name: string) => ({ name, bookings: 0, people: 0, revenue: 0, profit: 0, done: 0, upcoming: 0, items: [] as SoldItem[] });
  const out = Object.fromEntries(SALE_CATEGORIES.map((c) => [c, empty(c)])) as unknown as SalesSummary;
  const groups = new Map<string, AcctRow[]>();
  for (const r of rows) {
    if (!r.charged && r.service === "Other") continue; // corrections, not sales
    const k = `${r.groupKey}|${r.date}|${r.service}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const clients = new Set<string>();
  for (const g of groups.values()) {
    const main = [...g].sort((a, b) => b.charged - a.charged)[0];
    const cat = out[categoryOf(main.service)];
    const name = categoryOf(main.service) === "Transfer" ? main.service : (main.description || main.service).split(" — ")[0].trim();
    const revenue = g.reduce((s, r) => s + r.charged, 0);
    const profit = g.reduce((s, r) => s + rowMath(r, taxRatePct).net, 0);
    const people = Math.max(...g.map((r) => r.people || 0));
    let item = cat.items.find((i) => i.name.toLowerCase() === name.toLowerCase());
    if (!item) cat.items.push((item = { name, bookings: 0, people: 0, revenue: 0, profit: 0 }));
    for (const t of [cat, item]) {
      t.bookings += 1;
      t.people += people;
      t.revenue += revenue;
      t.profit += profit;
    }
    cat[main.date > today ? "upcoming" : "done"] += 1;
    clients.add(main.groupKey);
  }
  for (const c of SALE_CATEGORIES) out[c].items.sort((a, b) => b.bookings - a.bookings || b.revenue - a.revenue);
  const cats = SALE_CATEGORIES.map((c) => out[c]);
  return Object.assign(out, {
    customers: clients.size,
    bookings: cats.reduce((s, c) => s + c.bookings, 0),
    done: cats.reduce((s, c) => s + c.done, 0),
    upcoming: cats.reduce((s, c) => s + c.upcoming, 0),
    revenue: cats.reduce((s, c) => s + c.revenue, 0),
    profit: cats.reduce((s, c) => s + c.profit, 0),
  });
}

/** Years that have bookings (plus this year), newest first — the same year
    picker everywhere, so the dashboard, Profits and Accounting match. */
export const bookYears = (rows: Pick<AcctRow, "date">[], today: string) =>
  [...new Set([...rows.map((r) => r.date.slice(0, 4)), today.slice(0, 4)])].filter(Boolean).sort().reverse();
