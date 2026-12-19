// Run: node --experimental-strip-types scripts/accounting-check.mts
import assert from "node:assert";
import { countryFromPhone, matchPartner, DEFAULT_PARTNERS, buildBalances, periodStatement, rowMath, partnerTransferRate, seatPax, transferCostId, isBabyAge, parseStripeRef, isLocked, monthEnd, forPartner, whoPays, salesSummary } from "../src/lib/accounting.ts";
assert.equal(countryFromPhone("+1 8196647489")?.name, "Canada");
assert.equal(countryFromPhone("+1 (678) 717-7781")?.name, "USA");
assert.equal(countryFromPhone("+44 7946 472769")?.name, "United Kingdom");
assert.equal(countryFromPhone("+971 50 1234567")?.name, "UAE");
assert.equal(countryFromPhone("8196647489"), null);
assert.equal(matchPartner("JF tours", DEFAULT_PARTNERS)?.id, "jf");
assert.equal(matchPartner("Riviera Tours", DEFAULT_PARTNERS)?.id, "jf");
assert.equal(matchPartner("Azul Riviera", DEFAULT_PARTNERS)?.id, "azul-riviera");
assert.equal(matchPartner("tutcasa", DEFAULT_PARTNERS)?.name, "TutCasa");
const tc = DEFAULT_PARTNERS[0];
assert.equal(partnerTransferRate(tc, 3), 1300); assert.equal(partnerTransferRate(tc, 4), 1500);
const m = rowMath({ charged: 7400, cost: 6400, fee: 0, commission: 370 }, 0);
assert.equal(m.net, 630); assert.equal(m.tax, 0);
assert.equal(rowMath({ charged: 800, cost: 1000, fee: 0, commission: 0 }, 30).net, -200);
// Moussa collected cash & did the ride → owes us the profit; TutCasa billed → owes the price; JF did it → we owe cost.
const base = { key: "", editable: true, phone: null, groupKey: "", groupId: "", country: "", countryIso: "", people: 2, service: "Tour" as const, description: "", source: "", fee: 0, feeExact: false, note: "", stripeRef: "", method: "Cash", name: "x" };
const b = buildBalances([
  { ...base, date: "2026-09-02", provider: "Moussa", collectedBy: "Moussa", charged: 1200, cost: 800, affiliate: null, commission: 0 },
  { ...base, date: "2026-09-03", provider: "JF Tours", collectedBy: "TutCasa", charged: 1300, cost: 1000, affiliate: "TutCasa", commission: 0 },
  { ...base, date: "2026-09-04", provider: "Azul Riviera", collectedBy: "Amanah", charged: 7400, cost: 6400, affiliate: "TutCasa", commission: 370 },
  { ...base, date: "2099-01-01", provider: "Moussa", collectedBy: "Moussa", charged: 5000, cost: 0, affiliate: null, commission: 0 }, // upcoming: not counted yet
], [{ id: "p", date: "2026-09-05", partner: "TutCasa", direction: "received", kind: "settlement", method: "Transfer", amount: 1000, note: "" }], DEFAULT_PARTNERS);
const by = Object.fromEntries(b.map((x) => [x.name, x.balance]));
// Commission (370) counts as owed to TutCasa (no column of its own).
assert.deepEqual(by, { TutCasa: 1300 - 370 - 1000, Moussa: 400, JF: -1000, "Azul Riviera": -6400 });
// Transfer cost tiers by seated people; babies (under 2) don't take a seat.
assert.deepEqual([1, 2, 3, 4, 6, 7, 9].map(transferCostId), ["transfer-1", "transfer-2", "transfer-3", "transfer-4-6", "transfer-4-6", "transfer-7-8", "transfer-9plus"]);
assert.equal(seatPax({ adults: 2, kids: 2, kids_ages: "1, 6", passengers: 4 }), 3);
assert.equal(seatPax({ adults: 2, kids: 1, kids_ages: "8 months", passengers: 3 }), 2);
assert.equal(seatPax({ adults: null, kids: null, kids_ages: null, passengers: 5 }), 5);
assert.ok(isBabyAge("baby") && isBabyAge("0") && !isBabyAge("2") && !isBabyAge("12"));
// Ahmed: tour 7,850 paid by card on the provider's terminal, cost 6,700 → profit 1,150.
assert.equal(rowMath({ charged: 7850, cost: 6700, fee: 0, commission: 0 }, 0).net, 1150);
console.log("accounting checks OK");

// Stripe ref from a pasted dashboard link
assert.equal(parseStripeRef("https://dashboard.stripe.com/acct_1X/payments/pi_3AbC9xYz?foo=1"), "pi_3AbC9xYz");
assert.equal(parseStripeRef(" ch_123abc "), "ch_123abc");
assert.equal(parseStripeRef("1262"), "");
console.log("stripe ref ok");

// No opening numbers: history lines count like any other (Moussa: profit 850, then paid 850).
const mb = buildBalances(
  [{ ...base, date: "2026-08-01", provider: "Moussa", collectedBy: "Moussa", charged: 1650, cost: 800, affiliate: null, commission: 0 }],
  [{ id: "y", date: "2026-08-29", partner: "Moussa", direction: "received", kind: "settlement", method: "Cash", amount: 850, note: "", imported: true }],
  DEFAULT_PARTNERS
).find((x) => x.name === "Moussa")!;
assert.equal(mb.balance, 0);
console.log("history ok");

// Statements per month or year: each period starts where the last one ended.
const jf = DEFAULT_PARTNERS;
const jb = buildBalances([
  { ...base, date: "2026-09-10", provider: "JF", collectedBy: "JF", charged: 7850, cost: 6700, affiliate: null, commission: 0 }, // card on JF's terminal → +1150
  { ...base, date: "2026-10-05", provider: "JF", collectedBy: "Amanah", charged: 9000, cost: 8000, affiliate: null, commission: 0, method: "Stripe" }, // → −8000
], [
  { id: "c", date: "2026-10-06", partner: "JF", direction: "made", kind: "commission", method: "Cash", amount: 99, note: "" }, // commission sent counts too
  { id: "w", date: "2026-10-20", partner: "JF", direction: "made", kind: "settlement", method: "Wise", amount: 3000, note: "" },
], jf).find((x) => x.name === "JF")!;
const sep = periodStatement(jb, "2026-09"), oct = periodStatement(jb, "2026-10");
assert.deepEqual([sep.broughtForward, sep.owesUs, sep.carried], [0, 1150, 1150]);
assert.deepEqual([oct.broughtForward, oct.weOwe, oct.wePaid, oct.carried], [1150, 8000, 3099, 1150 - 8000 + 3099]);
assert.equal(jb.balance, oct.carried);
const y = periodStatement(jb, "2026");
assert.deepEqual([y.broughtForward, y.owesUs, y.weOwe, y.wePaid, y.carried], [0, 1150, 8000, 3099, jb.balance]);
assert.equal(periodStatement(jb, "2027").broughtForward, jb.balance);
console.log("statements ok");

// Package split between suppliers: JF is owed only its parts, the rest Amanah paid directly.
const ab = buildBalances([
  { ...base, date: "2026-11-03", provider: "Amanah", collectedBy: "Amanah", charged: 26463, cost: 21287, affiliate: null, commission: 0, method: "Stripe",
    parts: [{ partner: "JF", what: "Round-trip transportation", cost: 2000 }, { partner: "JF", what: "Akumal + Tulum", cost: 6250 }, { partner: "Amanah Vacations", what: "Driver expenses", cost: 1000 }] },
], [], DEFAULT_PARTNERS);
assert.equal(ab.find((x) => x.name === "JF")!.balance, -8250);
assert.ok(!ab.some((x) => x.name.toLowerCase() === "amanah"));
console.log("package split ok");

// Prepaid upcoming transfer: payment counts now, the service only after it happens.
const pre = buildBalances([
  { ...base, date: "2026-12-02", provider: "JF", collectedBy: "TutCasa", charged: 1300, cost: 1200, affiliate: null, commission: 0 },
], [{ id: "t", date: "2026-11-20", partner: "TutCasa", direction: "received", kind: "settlement", method: "Transfer", amount: 1300, note: "" }], DEFAULT_PARTNERS, "2026-11-24");
const tcu = pre.find((x) => x.name === "TutCasa")!, jfu = pre.find((x) => x.name === "JF")!;
assert.deepEqual([tcu.balance, tcu.upcoming.length, jfu.balance, jfu.upcoming.length], [-1300, 1, 0, 1]);
assert.equal(buildBalances([{ ...base, date: "2026-12-02", provider: "JF", collectedBy: "TutCasa", charged: 1300, cost: 1200, affiliate: null, commission: 0 }], [], DEFAULT_PARTNERS, "2026-12-03").find((x) => x.name === "JF")!.balance, -1200);
console.log("happened-only ok");

// Agreed close: the agreed number wins (drift shown), the next month starts from it; adjustments count; locked months.
{
  const closes = [{ id: "c", partner: "TutCasa", month: "2026-10", balance: 1000, agreedOn: "2026-11-02", note: "" }];
  const cl = buildBalances(
    [{ ...base, date: "2026-10-10", provider: "JF", collectedBy: "TutCasa", source: "TutCasa", charged: 1300, cost: 1200, affiliate: null, commission: 0 }],
    [{ id: "a", date: "2026-11-05", partner: "TutCasa", direction: "made", kind: "adjustment", method: "", amount: 200, note: "missed transfer" }],
    DEFAULT_PARTNERS, "2026-12-01", closes
  );
  const t = cl.find((x) => x.name === "TutCasa")!;
  assert.equal(t.drift, 300);
  assert.equal(t.balance, 1200);
  assert.equal(periodStatement(t, "2026-11").broughtForward, 1000);
  assert.equal(periodStatement(t, "2026-11").carried, 1200);
  assert.ok(t.lines[0].label.includes("their guest — they pay us"));
  assert.equal(t.lines[1].section, "adjustment");
  assert.equal(isLocked(closes, "tutcasa", "2026-10-31", DEFAULT_PARTNERS), true);
  assert.equal(isLocked(closes, "TutCasa", "2026-11-01", DEFAULT_PARTNERS), false);
  assert.equal(isLocked(closes, "JF", "2026-10-01", DEFAULT_PARTNERS), false);
  assert.equal(monthEnd("2027-02"), "2027-02-28");
  // Open account: starts at the agreed balance, only lines after the agreed month.
  const op = periodStatement(t, "open");
  assert.deepEqual([op.broughtForward, op.lines.length, op.carried], [1000, 1, 1200]);
  assert.equal(forPartner(t.lines[0].label, "TutCasa").includes("TutCasa's guest — TutCasa pays Amanah"), true);
  assert.equal(whoPays(1200, "TutCasa"), "TutCasa pays Amanah $1,200");
  assert.equal(whoPays(-50, "JF"), "Amanah pays JF $50");
  console.log("closes + adjustments ok");
}

// What we sold: a split park ticket counts once, corrections aren't sales, transfers grouped.
{
  const r = (o: Partial<typeof base>) => ({ ...base, groupKey: "g1", people: 2, cost: 0, fee: 0, commission: 0, ...o });
  const s = salesSummary([
    r({ date: "2026-10-30", service: "Park", description: "Xcaret Plus", charged: 7000 }),
    r({ date: "2026-10-30", service: "Park", description: "Xcaret Plus — part paid through TutCasa", charged: 1800 }),
    r({ date: "2026-11-01", service: "Other", description: "JF correction", charged: 0, cost: 350 }),
    r({ date: "2026-11-02", service: "Airport pickup", charged: 1300 }),
    r({ date: "2027-01-02", service: "Airport drop-off", charged: 1300, groupKey: "g2" }),
  ] as never, "2026-12-06");
  assert.deepEqual([s.Park.bookings, s.Park.items[0].name, s.Park.revenue, s.Other.bookings], [1, "Xcaret Plus", 8800, 0]);
  assert.deepEqual([s.Transfer.bookings, s.Transfer.done, s.Transfer.upcoming, s.customers], [2, 1, 1, 2]);
  console.log("sales summary ok");
}

// Dated tax: 0% until Dec 31 2026, 30% from Jan 1 2027 — each booking by its service date.
{
  const { taxOn, bookTax } = await import("../src/lib/accounting.ts");
  const tax = bookTax({ taxRate: 0, taxChanges: [{ from: "2027-01-01", rate: 30 }] });
  assert.equal(taxOn(tax, "2026-12-31"), 0);
  assert.equal(taxOn(tax, "2027-01-01"), 30);
  assert.equal(rowMath({ charged: 1300, cost: 1000, fee: 0, commission: 0, date: "2026-12-09" }, tax).tax, 0);
  assert.equal(rowMath({ charged: 1300, cost: 1000, fee: 0, commission: 0, date: "2027-01-02" }, tax).tax, 90);
  console.log("dated tax ok");
}

// Provider limits: Enrique takes 4 people max (babies count — they still ride).
import { providerTooSmall, providerTransferCost } from "../src/lib/accounting.ts";
const enrique = { ...DEFAULT_PARTNERS[1], id: "enrique", name: "Enrique", transferCosts: { "1": 900, "4": 900 }, maxPeople: 4 };
const jfp = { ...DEFAULT_PARTNERS[2], transferCosts: { "2": 1000, "3": 1100, "7": 1500 } };
assert.equal(providerTransferCost(jfp, 3), 1100); assert.equal(providerTransferCost(jfp, 8), 0); assert.equal(providerTransferCost(null, 3), 0);
assert.equal(providerTransferCost(enrique, 4), 900);
assert.equal(providerTooSmall(enrique, 4), "");
assert.match(providerTooSmall(enrique, 5), /at most 4/);
assert.equal(providerTooSmall(DEFAULT_PARTNERS[2], 12), ""); // JF: no limit
console.log("provider limits ok");

// A correction dated ahead waits for its date; a payment counts at once.
const adjAhead = [{ id: "a", date: "2026-12-22", kind: "adjustment", note: "x", amount: 1150, method: "", partner: "JF", direction: "made" }] as Parameters<typeof buildBalances>[1];
const jfOn = (d: string, pays = adjAhead) => buildBalances([], pays, DEFAULT_PARTNERS, d).find((b) => b.name === "JF")!;
assert.equal(jfOn("2026-12-18").balance, 0);
assert.equal(jfOn("2026-12-18").upcoming.length, 1);
assert.equal(jfOn("2026-12-22").balance, 1150);
assert.equal(jfOn("2026-12-18", [{ ...adjAhead[0], kind: "settlement" }]).balance, 1150);
console.log("future corrections wait ok");

// Expenses: Amanah owes whoever paid from their own pocket, never itself.
import { OWED_PEOPLE, expensesUsd, owedTo } from "../src/lib/accounting.ts";
const exps = [["Maher", 100], ["Moussa", 20], ["Amanah", 7], [undefined, 5]].map(([paidBy, amount], i) => ({ id: `${i}`, date: "2026-09-01", name: "x", description: "", amount, paidBy })) as Parameters<typeof owedTo>[0];
assert.deepEqual(OWED_PEOPLE.map((p) => owedTo(exps, p)), [100, 20]);
console.log("expenses owed ok");

// Salary note: Sep → Dec is 4 months, over a year end too, and nothing before it starts.
import { salaryMonths } from "../src/lib/accounting.ts";
const sal = { person: "Maher", from: "2026-09", monthly: 25000 };
assert.deepEqual(["2026-08-31", "2026-09-01", "2026-12-19", "2027-01-02"].map((d) => salaryMonths(sal, d)), [0, 1, 4, 5]);
console.log("salary note ok");

// Paid back: the owed amount goes down for that person only, to the cent.
const back = [{ id: "r", date: "2026-12-19", person: "Maher", amount: 40.1, note: "" }];
assert.deepEqual(OWED_PEOPLE.map((p) => owedTo(exps, p, back)), [59.9, 20]);
console.log("paid back ok");

// Dollars on expenses: the real USD bill when there is one, else pesos at the website rate.
const bill = { id: "u", date: "2026-12-01", name: "", description: "", amount: 493.03, usd: 26.65 };
assert.equal(expensesUsd([bill], 17), 26.65);
assert.equal(expensesUsd([bill, { ...bill, amount: 170, usd: undefined }], 17), 36.65);
console.log("expense dollars ok");
