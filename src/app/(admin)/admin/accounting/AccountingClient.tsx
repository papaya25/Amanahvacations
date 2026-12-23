"use client";

/* The accounting book. Rows arrive fully computed from the server; this
   component only slices them (by month / year / partner), shows the math and
   sends edits back. Every number is MXN. */

import { Fragment, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  OWED_PEOPLE,
  PAYERS,
  PAYMENT_METHODS,
  owedTo,
  expensesUsd,
  SERVICE_TYPES,
  SOURCES,
  buildBalances,
  cancunToday,
  forPartner,
  isLocked,
  periodStatement,
  salaryMonths,
  whoPays,
  bookYears,
  bookTax,
  taxLabel,
  type Tax,
  salesSummary,
  type BalanceLine,
  matchPartner,
  rowMath,
  type AcctRow,
  type Book,
  type LedgerEntry,
  type Partner,
  type PartnerBalance,
  type Payment,
  type ServiceType,
} from "@/lib/accounting";
import { bookAdd, bookDelete, bookUpdate, saveRow, setTaxChanges, uploadReceipt } from "./actions";
import type { AccountingData } from "./data";

const mx = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const pct = (x: number | null) => (x == null ? "—" : `${Math.round(x * 100)}%`);
const neg = (n: number) => (n < 0 ? "text-terracotta" : "");
const monthLabel = (m: string) =>
  new Date(`${m}-01T00:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });
const dayLabel = (d: string) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short" }) : "—";
const today = cancunToday;
const usd = (n: number, rate: number) => `${n < 0 ? "−" : ""}US$${Math.abs(Math.round(n / rate)).toLocaleString("en-US")}`;

/** Expenses in dollars, with cents (bills charged in USD show the exact amount). */
const expUsd = (list: Book["expenses"], rate: number) => `US$${expensesUsd(list, rate).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ── Export for the accountant: CSV (opens directly in Excel) ──────────── */
function saveCsv(filename: string, lines: unknown[][]) {
  const cell = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "\ufeff" + lines.map((l) => l.map(cell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function downloadCsv(filename: string, rows: AcctRow[], book: Book, period: string, tax: Tax, rate: number) {
  const p = (x: number | null) => (x == null ? "" : Math.round(x * 1000) / 10);
  const lines: unknown[][] = [
    [`Amanah Vacations — accounting ${period} (MXN; USD at ${rate} MXN per USD; tax ${taxLabel(tax)})`],
    [],
    ["SERVICES"],
    ["Date", "Group", "Name", "Country", "People", "Service", "Description", "Came from", "Affiliate", "Provider", "Collected by",
      "Charged MXN", "Charged USD", "Method", "Our cost", "Fees", "Fee exact (Stripe)", "Commission", "Profit before comm.",
      "Net profit", "Margin before comm. %", "% after fees & comm.", "Tax", "Profit after tax", "Profit after tax USD", "% after tax", "Note"],
  ];
  for (const r of rows) {
    const m = rowMath(r, tax);
    lines.push([r.date, r.groupId, r.name, r.country, r.people, r.service, r.description, r.source, r.affiliate ?? "", r.provider, r.collectedBy,
      r.charged, Math.round(r.charged / rate), r.method, r.cost, r.fee, r.feeExact ? "yes" : "", r.commission, m.gross,
      m.net, p(m.marginBefore), p(m.marginAfterFees), m.tax, m.afterTax, Math.round(m.afterTax / rate), p(m.marginAfterTax), r.note]);
  }
  const t = totals(rows, tax);
  lines.push(["TOTAL", "", "", "", "", "", "", "", "", "", "", t.charged, Math.round(t.charged / rate), "", t.cost, t.fee, "", t.commission, t.gross, t.net, "", "", t.tax, t.afterTax, Math.round(t.afterTax / rate)]);
  const pays = book.payments.filter((x) => x.date.startsWith(period));
  lines.push([], ["PAYMENTS"], ["Date", "Partner", "Direction", "For", "Method", "Amount MXN", "Note", "Receipt"]);
  pays.forEach((x) => lines.push([x.date, x.partner, x.direction === "received" ? "They paid us" : "We paid them", x.kind, x.method, x.amount, x.note, x.receipt ? "yes" : ""]));
  const exps = book.expenses.filter((x) => x.date.startsWith(period));
  lines.push([], ["BUSINESS EXPENSES"], ["Date", "Expense", "Description", "Amount MXN", "Receipt"]);
  exps.forEach((x) => lines.push([x.date, x.name, x.description, x.amount, x.receipt ? "yes" : ""]));
  lines.push(["TOTAL EXPENSES", "", "", exps.reduce((s, x) => s + x.amount, 0)]);
  saveCsv(filename, lines);
}

/** A partner's statement worded for them — the same content as the PDF. */
function downloadStatement(b: PartnerBalance, period: string, label: string) {
  const st = periodStatement(b, period);
  const up = period === "open" || cancunToday().startsWith(period) ? b.upcoming : [];
  const KIND = { theyOwe: "Service", theirCost: "Service cost", commission: "Commission", payment: "Payment", adjustment: "Adjustment" };
  let run = st.broughtForward;
  const lines: unknown[][] = [
    [`Amanah Vacations — statement of account — ${b.name} — ${label}`],
    [`Issued ${cancunToday()} · MXN · + = ${b.name} owes Amanah · − = Amanah owes ${b.name}`],
    [],
    ["Date", "Type", "Details", "Amount MXN", "Balance MXN"],
    ["", "", period === "open" && b.agreed ? `Agreed balance at the end of ${monthLabel(b.agreed.month)}` : period === "open" ? "Opening balance" : "Balance brought forward", "", st.broughtForward],
    ...st.lines.map((l) => [l.date, KIND[l.section], forPartner(l.label, b.name), l.amount, (run += l.amount)]),
  ];
  if (up.length) {
    lines.push([], ["BOOKED, NOT DONE YET"], ["Date", "", "Details", "Amount MXN"]);
    up.forEach((l) => lines.push([l.date, "", forPartner(l.label, b.name), l.amount]));
  }
  const upTotal = up.reduce((s, l) => s + l.amount, 0);
  lines.push([], [up.length ? "To settle everything done until today" : "Balance", "", whoPays(st.carried, b.name)]);
  if (up.length) lines.push(["To settle including the booked services", "", whoPays(st.carried + upTotal, b.name)]);
  saveCsv(`${b.name} statement ${period === "open" ? cancunToday() : period}.csv`, lines);
}

/** "Attach receipt": uploads to the private bucket, hands back the stored path. */
function ReceiptPicker({ label = "Attach receipt", onUploaded }: { label?: string; onUploaded: (path: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-forest underline underline-offset-2">
      <input
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setError("");
          const fd = new FormData();
          fd.append("file", file);
          const res = await uploadReceipt(fd);
          setBusy(false);
          if (res.ok && res.path) onUploaded(res.path);
          else setError(res.error ?? "Upload failed.");
        }}
      />
      {busy ? "Uploading…" : label}
      {error && <span className="font-medium text-terracotta no-underline">{error}</span>}
    </label>
  );
}

function ReceiptLink({ path, urls }: { path?: string; urls: Record<string, string> }) {
  if (!path) return null;
  return urls[path] ? (
    <a href={urls[path]} target="_blank" rel="noopener noreferrer" className="text-[12px] font-semibold text-forest underline underline-offset-2">
      Receipt
    </a>
  ) : (
    <span className="text-[12px] text-sage">Receipt saved</span>
  );
}

const inputCls =
  "w-full rounded-lg border-[1.5px] border-sand bg-white px-2.5 py-2 text-[12.5px] text-ink outline-none focus:border-forest";
const labelCls = "mb-0.5 block text-[10px] font-semibold uppercase tracking-[1.2px] text-forest";
const btn =
  "rounded-full bg-forest px-4 py-2 text-[12.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-40";
const btnGhost =
  "rounded-full border border-sand bg-white px-3.5 py-1.5 text-[12px] font-semibold text-ink transition hover:border-forest disabled:opacity-40";

const TABS = [
  { id: "overview", label: "Where we stand" },
  { id: "log", label: "Monthly log" },
  { id: "balances", label: "Who owes whom" },
  { id: "payments", label: "Payments in / out" },
  { id: "commissions", label: "Commissions" },
  { id: "year", label: "Year summary" },
  { id: "expenses", label: "Business expenses" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function AccountingClient({ rows, book, partners, rateUSD, receiptUrls }: AccountingData) {
  const [tab, setTab] = useState<Tab>("overview");
  const [payDraft, setPayDraft] = useState<Partial<Payment> | null>(null);
  const tax = bookTax(book);
  const partnerNames = partners.map((p) => p.name);

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-[13px] font-semibold transition ${
              tab === t.id ? "bg-forest text-white" : "border border-sand bg-white text-ink hover:border-forest"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "overview" && <OverviewTab rows={rows} book={book} partners={partners} />}
      {tab === "log" && <LogTab rows={rows} book={book} tax={tax} rate={rateUSD} partners={partners} />}
      {tab === "balances" && (
        <BalancesTab
          rows={rows}
          book={book}
          partners={partners}
          onSettle={(d) => {
            setPayDraft(d);
            setTab("payments");
          }}
        />
      )}
      {tab === "payments" && <PaymentsTab book={book} partners={partners} partnerNames={partnerNames} draft={payDraft} receiptUrls={receiptUrls} />}
      {tab === "commissions" && <CommissionsTab rows={rows} book={book} partners={partners} />}
      {tab === "year" && <YearTab rows={rows} book={book} partners={partners} rate={rateUSD} />}
      {tab === "expenses" && <ExpensesTab book={book} rate={rateUSD} receiptUrls={receiptUrls} />}
    </>
  );
}

/* ── Shared bits ──────────────────────────────────────────────────────── */

function Box({ title, desc, children, right }: { title?: string; desc?: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="mb-5 rounded-[18px] border border-sand bg-white p-5">
      {(title || right) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-serif text-[20px] font-semibold text-ink">{title}</h2>}
            {desc && <p className="mt-0.5 max-w-[720px] text-[12.5px] leading-[1.6] text-sage">{desc}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

function Stat({ label, value, hint, bad }: { label: string; value: string; hint?: string; bad?: boolean }) {
  return (
    <div className="rounded-xl border border-sand bg-cream/40 p-3.5">
      <div className="text-[10.5px] font-semibold uppercase tracking-[1.5px] text-sage">{label}</div>
      <div className={`mt-1 font-serif text-[22px] font-semibold ${bad ? "text-terracotta" : "text-ink"}`}>{value}</div>
      {hint && <div className="text-[11.5px] text-sage">{hint}</div>}
    </div>
  );
}

const th = "whitespace-nowrap border-b border-sand px-2.5 py-2 text-left text-[10px] font-semibold uppercase tracking-[1px] text-sage";
const td = "whitespace-nowrap border-b border-sand/60 px-2.5 py-2 text-[12.5px] text-ink";
const tdr = `${td} text-right tabular-nums`;

function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await fn();
    setBusy(false);
    if (!res.ok) setError(res.error ?? "Something went wrong.");
    else {
      after?.();
      router.refresh();
    }
  };
  return { busy, error, run };
}

function totals(rs: AcctRow[], tax: Tax) {
  const t = { charged: 0, cost: 0, fee: 0, commission: 0, gross: 0, net: 0, tax: 0, afterTax: 0 };
  for (const r of rs) {
    const m = rowMath(r, tax);
    t.charged += r.charged;
    t.cost += r.cost;
    t.fee += r.fee;
    t.commission += r.commission;
    t.gross += m.gross;
    t.net += m.net;
    t.tax += m.tax;
    t.afterTax += m.afterTax;
  }
  return t;
}

/* ── Tab 1: monthly log ───────────────────────────────────────────────── */

function LogTab({ rows, book, tax, rate, partners }: { rows: AcctRow[]; book: Book; tax: Tax; rate: number; partners: Partner[] }) {
  const months = useMemo(() => {
    const set = new Set(rows.map((r) => r.date.slice(0, 7)).filter(Boolean));
    set.add(today().slice(0, 7));
    return [...set].sort().reverse();
  }, [rows]);
  const [month, setMonth] = useState(months[0]);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // Filters (service, came from, collected by, method, country) — totals and the Excel follow them.
  const [flt, setFlt] = useState({ service: "", source: "", collectedBy: "", method: "", country: "" });
  const FILTERS: [keyof typeof flt, string][] = [["service", "All services"], ["source", "Came from: all"], ["collectedBy", "Collected by: all"], ["method", "All methods"], ["country", "All countries"]];
  const monthRows = rows.filter((r) => r.date.startsWith(month));
  const list = monthRows.filter((r) => FILTERS.every(([k]) => !flt[k] || (r[k] || "—") === flt[k]));
  const t = totals(list, tax);
  const groups = new Set(list.map((r) => r.groupId)).size;
  const idx = months.indexOf(month);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className={btnGhost} disabled={idx >= months.length - 1} onClick={() => setMonth(months[idx + 1])}>←</button>
        <select value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-full border border-sand bg-white px-4 py-2 text-[13.5px] font-semibold text-ink outline-none">
          {months.map((m) => (
            <option key={m} value={m}>{monthLabel(m)}</option>
          ))}
        </select>
        <button className={btnGhost} disabled={idx <= 0} onClick={() => setMonth(months[idx - 1])}>→</button>
        <button className={`${btnGhost} ml-auto`} onClick={() => downloadCsv(`amanah-accounting-${month}.csv`, list, book, month, tax, rate)}>
          Download for my accountant (Excel)
        </button>
        <button className={btnGhost} onClick={() => setAdding((a) => !a)}>
          {adding ? "− Close" : "+ Add a service that isn't in the system"}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map(([k, all]) => {
          const opts = [...new Set(monthRows.map((r) => r[k] || "—"))].sort();
          return (
            <select key={k} value={flt[k]} onChange={(e) => setFlt((f) => ({ ...f, [k]: e.target.value }))} className={`rounded-full border bg-white px-3.5 py-1.5 text-[12.5px] text-ink outline-none ${flt[k] ? "border-forest font-semibold" : "border-sand"}`}>
              <option value="">{all}</option>
              {opts.map((o) => (<option key={o} value={o}>{o}</option>))}
            </select>
          );
        })}
        {FILTERS.some(([k]) => flt[k]) && (
          <button className="text-[12.5px] font-semibold text-forest underline" onClick={() => setFlt({ service: "", source: "", collectedBy: "", method: "", country: "" })}>Clear filters</button>
        )}
      </div>

      {adding && (
        <Box title="New service line" desc="For anything sold outside the website and the booking forms. Bookings, transfers and TutCasa tours appear here on their own.">
          <EntryForm partners={partners} onDone={() => setAdding(false)} />
        </Box>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Groups / services" value={`${groups} / ${list.length}`} />
        <Stat label="Charged" value={mx(t.charged)} hint={usd(t.charged, rate)} />
        <Stat label="Our cost" value={mx(t.cost)} />
        <Stat label="Fees + commission" value={mx(t.fee + t.commission)} />
        <Stat label="Net profit" value={mx(t.net)} hint={pct(t.charged ? t.net / t.charged : null) + " of charged"} bad={t.net < 0} />
        <Stat label="After tax" value={mx(t.afterTax)} hint={`${usd(t.afterTax, rate)} · tax ${taxLabel(tax)}`} bad={t.afterTax < 0} />
      </div>

      <div className="overflow-x-auto rounded-[18px] border border-sand bg-white">
        <table className="min-w-full border-collapse">
          <thead>
            <tr>
              {["Date", "Group", "Name", "Country", "Ppl", "Service", "Description", "Came from", "Provider", "Collected by"].map((h) => (
                <th key={h} className={th}>{h}</th>
              ))}
              {["Charged", "Charged USD", "Method", "Our cost", "Fees", "Commission", "Net profit", "Margin before comm.", "% after fees & comm.", "Tax", "Profit after tax", "After tax USD", "% after tax"].map((h) => (
                <th key={h} className={`${th} ${h === "Method" ? "" : "text-right"}`}>{h}</th>
              ))}
              <th className={th}>Note</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={26} className="px-4 py-10 text-center text-[13px] italic text-sage">No services this month.</td>
              </tr>
            )}
            {list.map((r) => {
              const m = rowMath(r, tax);
              return (
                <Fragment key={r.key}>
                  <tr className="hover:bg-cream/50">
                    <td className={td}>{dayLabel(r.date)}</td>
                    <td className={`${td} font-mono text-[11.5px] text-sage`}>{r.groupId}</td>
                    <td className={`${td} font-medium`}>{r.name || "—"}</td>
                    <td className={td}>{r.country || <span className="text-sage">?</span>}</td>
                    <td className={tdr}>{r.people}</td>
                    <td className={td}>{r.service}</td>
                    <td className={`${td} max-w-[220px] truncate`} title={r.description}>{r.description || "—"}</td>
                    <td className={td}>{r.source}</td>
                    <td className={td}>{r.provider || <span className="text-sage">—</span>}</td>
                    <td className={td}>{r.collectedBy}</td>
                    <td className={tdr}>{mx(r.charged)}</td>
                    <td className={`${tdr} text-sage`}>{usd(r.charged, rate)}</td>
                    <td className={td}>{r.method || "—"}</td>
                    <td className={tdr}>{mx(r.cost)}</td>
                    <td className={tdr} title={r.fee ? (r.feeExact ? "Exact fee from Stripe" : "Estimated") : ""}>
                      {r.fee ? `${mx(r.fee)}${r.feeExact ? " ✓" : ""}` : "—"}
                    </td>
                    <td className={tdr}>{r.commission ? mx(r.commission) : "—"}</td>
                    <td className={`${tdr} font-semibold ${neg(m.net)}`}>{mx(m.net)}</td>
                    <td className={`${tdr} ${neg(m.gross)}`}>{pct(m.marginBefore)}</td>
                    <td className={`${tdr} ${neg(m.net)}`}>{pct(m.marginAfterFees)}</td>
                    <td className={tdr}>{m.tax ? mx(m.tax) : "—"}</td>
                    <td className={`${tdr} ${neg(m.afterTax)}`}>{mx(m.afterTax)}</td>
                    <td className={`${tdr} text-sage`}>{usd(m.afterTax, rate)}</td>
                    <td className={`${tdr} ${neg(m.afterTax)}`}>{pct(m.marginAfterTax)}</td>
                    <td className={`${td} max-w-[200px] truncate text-sage`} title={r.note}>{r.note}</td>
                    <td className={td}>
                      {r.editable ? (
                        <button className="text-[12px] font-semibold text-forest underline underline-offset-2" onClick={() => setEditing(editing === r.key ? null : r.key)}>
                          {editing === r.key ? "Close" : "Edit"}
                        </button>
                      ) : (
                        <span className="text-[11px] text-sage" title="Automatic: TutCasa stays keep 10%">auto</span>
                      )}
                    </td>
                  </tr>
                  {editing === r.key && (
                    <tr>
                      <td colSpan={26} className="border-b border-sand bg-cream/40 px-4 py-4">
                        <RowEditor row={r} partners={partners} onDone={() => setEditing(null)} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          {list.length > 0 && (
            <tfoot>
              <tr className="bg-cream/60 font-semibold">
                <td className={td} colSpan={10}>Total {monthLabel(month)}</td>
                <td className={tdr}>{mx(t.charged)}</td>
                <td className={tdr}>{usd(t.charged, rate)}</td>
                <td className={td} />
                <td className={tdr}>{mx(t.cost)}</td>
                <td className={tdr}>{mx(t.fee)}</td>
                <td className={tdr}>{mx(t.commission)}</td>
                <td className={`${tdr} ${neg(t.net)}`}>{mx(t.net)}</td>
                <td className={tdr}>{pct(t.charged ? t.gross / t.charged : null)}</td>
                <td className={tdr}>{pct(t.charged ? t.net / t.charged : null)}</td>
                <td className={tdr}>{mx(t.tax)}</td>
                <td className={`${tdr} ${neg(t.afterTax)}`}>{mx(t.afterTax)}</td>
                <td className={tdr}>{usd(t.afterTax, rate)}</td>
                <td className={tdr}>{pct(t.charged ? t.afterTax / t.charged : null)}</td>
                <td className={td} colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="mt-3 text-[12px] leading-[1.6] text-sage">
        <strong>Collected by</strong> = who received the client&apos;s money. If a partner collected it (TutCasa for its
        transfers, a driver paid in cash), they owe it to you — see &ldquo;Who owes whom&rdquo;. Fees marked ✓ are the exact
        amounts Stripe charged; others are estimates. A negative profit is shown in red — it&apos;s allowed.
      </p>
    </>
  );
}

function sourceOptions(partners: Partner[], current: string) {
  const list = [...SOURCES, ...partners.filter((p) => p.affiliate).map((p) => p.name)];
  return current && !list.includes(current) ? [current, ...list] : list;
}

function PartnerDatalist({ id, partners }: { id: string; partners: Partner[] }) {
  return (
    <datalist id={id}>
      {partners.map((p) => (
        <option key={p.id} value={p.name} />
      ))}
    </datalist>
  );
}

/** Stripe order: from our price to the pesos that reached the bank, line by line. */
function StripeBreakdown({ row }: { row: AcctRow }) {
  const quoted = row.quoted ?? 0;
  const fx = row.charged - quoted;
  const line = (label: string, v: string, strong = false) => (
    <div className="flex justify-between gap-6">
      <span className={strong ? "font-semibold text-ink" : "text-sage"}>{label}</span>
      <span className={strong ? "font-semibold text-ink" : "text-ink"}>{v}</span>
    </div>
  );
  return (
    <div className="mb-3 max-w-md rounded-xl border border-forest/30 bg-forest/5 px-4 py-3 text-[12.5px] leading-[1.8]">
      <div className="mb-1 font-semibold text-forest">Stripe payment, step by step</div>
      {line("Client paid at your exchange rate (incl. 5% card fee)", mx(quoted))}
      {line(`Exchange-rate ${fx >= 0 ? "gain" : "loss"} (Stripe's rate)`, `${fx >= 0 ? "+" : "−"}${mx(Math.abs(fx))}`)}
      {line("= Stripe charged", mx(row.charged), true)}
      {line(`Stripe's fee${row.feeExact ? "" : " (estimate)"}`, `−${mx(row.fee)}`)}
      {line("= You received", mx(row.charged - row.fee), true)}
    </div>
  );
}

/** Edit one row. Sends only what changed; for entries the whole line is editable. */
function RowEditor({ row, partners, onDone }: { row: AcctRow; partners: Partner[]; onDone: () => void }) {
  const isEntry = row.key.startsWith("e:");
  const initial = {
    date: row.date, name: row.name, phone: row.phone ?? "", people: row.people, service: row.service, description: row.description,
    source: row.source, provider: row.provider, collectedBy: row.collectedBy, charged: row.charged, method: row.method,
    cost: row.cost, fee: row.fee, stripeRef: row.stripeRef, commission: row.commission, country: row.country, note: row.note,
  };
  const [f, setF] = useState(initial);
  const set = (k: keyof typeof f, v: string | number) => setF((p) => ({ ...p, [k]: v }));
  const { busy, error, run } = useRun();
  const editable: (keyof typeof f)[] = isEntry
    ? (Object.keys(initial) as (keyof typeof f)[])
    : ["source", "provider", "collectedBy", "charged", "method", "cost", "fee", "stripeRef", "commission", "country", "note"];
  const save = () => {
    const patch: Record<string, string | number> = {};
    for (const k of editable) if (f[k] !== initial[k]) patch[k] = f[k];
    if (!Object.keys(patch).length) return onDone();
    run(() => saveRow(row.key, patch), onDone);
  };
  const num = (k: keyof typeof f) => (
    <input type="number" className={inputCls} value={f[k] === 0 ? "" : f[k]} placeholder="0" onChange={(e) => set(k, Number(e.target.value) || 0)} />
  );
  const listId = `partners-${row.key}`;

  return (
    <div>
      <PartnerDatalist id={listId} partners={partners} />
      {row.quoted !== undefined && <StripeBreakdown row={row} />}
      <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {isEntry && (
          <>
            <div><span className={labelCls}>Date</span><input type="date" className={inputCls} value={f.date} onChange={(e) => set("date", e.target.value)} /></div>
            <div><span className={labelCls}>Name</span><input className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div><span className={labelCls}>Phone</span><input className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 …" /></div>
            <div><span className={labelCls}>People</span>{num("people")}</div>
            <div>
              <span className={labelCls}>Service</span>
              <select className={inputCls} value={f.service} onChange={(e) => set("service", e.target.value)}>
                {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s === "Other" ? "Other / concierge" : s}</option>)}
              </select>
            </div>
            <div><span className={labelCls}>Description</span><input className={inputCls} value={f.description} onChange={(e) => set("description", e.target.value)} /></div>
          </>
        )}
        <div>
          <span className={labelCls}>Came from</span>
          <select className={inputCls} value={f.source} onChange={(e) => set("source", e.target.value)}>
            {sourceOptions(partners, f.source).map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div><span className={labelCls}>Provider (did the service)</span><input list={listId} className={inputCls} value={f.provider} onChange={(e) => set("provider", e.target.value)} /></div>
        <div>
          <span className={labelCls}>Money collected by</span>
          <select className={inputCls} value={f.collectedBy} onChange={(e) => set("collectedBy", e.target.value)}>
            {["Amanah", ...partners.map((p) => p.name)].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div><span className={labelCls}>Charged (MXN)</span>{num("charged")}</div>
        <div>
          <span className={labelCls}>Payment method</span>
          <select className={inputCls} value={f.method} onChange={(e) => set("method", e.target.value)}>
            {[...new Set(["", f.method, ...PAYMENT_METHODS])].map((m) => <option key={m} value={m}>{m || "—"}</option>)}
          </select>
        </div>
        <div><span className={labelCls}>Our cost</span>{num("cost")}</div>
        <div><span className={labelCls}>Fees (Stripe / PayPal)</span>{num("fee")}</div>
        {!isEntry && (
          <div>
            <span className={labelCls}>Stripe payment ID</span>
            <input className={inputCls} value={f.stripeRef} onChange={(e) => set("stripeRef", e.target.value.trim())} placeholder="pi_… or paste the Stripe link" />
          </div>
        )}
        <div><span className={labelCls}>Commission</span>{num("commission")}</div>
        <div><span className={labelCls}>Country</span><input className={inputCls} value={f.country} onChange={(e) => set("country", e.target.value)} /></div>
        <div className="sm:col-span-2"><span className={labelCls}>Note</span><input className={inputCls} value={f.note} onChange={(e) => set("note", e.target.value)} /></div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className={btn} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
        <button className={btnGhost} onClick={onDone}>Cancel</button>
        {isEntry && (
          <button
            className={`${btnGhost} ml-auto hover:border-terracotta hover:text-terracotta`}
            disabled={busy}
            onClick={() => confirm("Delete this line from the books?") && run(() => bookDelete("entries", row.key.slice(2)), onDone)}
          >
            Delete line
          </button>
        )}
        {error && <span className="text-[12px] font-medium text-terracotta">{error}</span>}
      </div>
    </div>
  );
}

function EntryForm({ partners, onDone }: { partners: Partner[]; onDone: () => void }) {
  const blank: Omit<LedgerEntry, "id"> = {
    date: today(), name: "", group: "", phone: "", country: "", people: 2, service: "Tour" as ServiceType, description: "",
    source: "WhatsApp / direct", provider: "", collectedBy: "Amanah", charged: 0, method: "Cash", cost: 0, fee: 0, commission: 0, note: "",
  };
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof f, v: string | number) => setF((p) => ({ ...p, [k]: v }));
  const { busy, error, run } = useRun();
  const num = (k: keyof typeof f) => (
    <input type="number" className={inputCls} value={f[k] === 0 ? "" : f[k]} placeholder="0" onChange={(e) => set(k, Number(e.target.value) || 0)} />
  );
  return (
    <div>
      <PartnerDatalist id="partners-new" partners={partners} />
      <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div><span className={labelCls}>Date *</span><input type="date" className={inputCls} value={f.date} onChange={(e) => set("date", e.target.value)} /></div>
        <div><span className={labelCls}>Client name *</span><input className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><span className={labelCls}>Phone</span><input className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 … (finds the country)" /></div>
        <div><span className={labelCls}>People</span>{num("people")}</div>
        <div>
          <span className={labelCls}>Service</span>
          <select className={inputCls} value={f.service} onChange={(e) => set("service", e.target.value)}>
            {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s === "Other" ? "Other / concierge" : s}</option>)}
          </select>
        </div>
        <div><span className={labelCls}>Description</span><input className={inputCls} value={f.description} onChange={(e) => set("description", e.target.value)} /></div>
        <div>
          <span className={labelCls}>Came from</span>
          <select className={inputCls} value={f.source} onChange={(e) => set("source", e.target.value)}>
            {sourceOptions(partners, "").map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div><span className={labelCls}>Provider</span><input list="partners-new" className={inputCls} value={f.provider} onChange={(e) => set("provider", e.target.value)} /></div>
        <div>
          <span className={labelCls}>Money collected by</span>
          <select className={inputCls} value={f.collectedBy} onChange={(e) => set("collectedBy", e.target.value)}>
            {["Amanah", ...partners.map((p) => p.name)].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div><span className={labelCls}>Charged (MXN) *</span>{num("charged")}</div>
        <div>
          <span className={labelCls}>Payment method</span>
          <select className={inputCls} value={f.method} onChange={(e) => set("method", e.target.value)}>
            {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div><span className={labelCls}>Our cost</span>{num("cost")}</div>
        <div><span className={labelCls}>Fees</span>{num("fee")}</div>
        <div><span className={labelCls}>Commission</span>{num("commission")}</div>
        <div><span className={labelCls}>Country</span><input className={inputCls} value={f.country} onChange={(e) => set("country", e.target.value)} placeholder="auto from phone" /></div>
        <div><span className={labelCls}>Group code</span><input className={inputCls} value={f.group} onChange={(e) => set("group", e.target.value)} placeholder="optional" /></div>
        <div className="sm:col-span-2"><span className={labelCls}>Note</span><input className={inputCls} value={f.note} onChange={(e) => set("note", e.target.value)} /></div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button className={btn} disabled={busy || !f.name.trim() || !f.date} onClick={() => run(() => bookAdd("entries", f), onDone)}>
          {busy ? "Saving…" : "Add to the books"}
        </button>
        {error && <span className="text-[12px] font-medium text-terracotta">{error}</span>}
      </div>
    </div>
  );
}

/* ── Tab 2: who owes whom ─────────────────────────────────────────────── */

function BalancesTab({
  rows, book, partners, onSettle,
}: { rows: AcctRow[]; book: Book; partners: Partner[]; onSettle: (d: Partial<Payment>) => void }) {
  const all = buildBalances(rows, book.payments, partners, cancunToday(), book.closes).filter((b) => b.partnerId || b.lines.length || b.upcoming.length);
  // Month by month like the Excel sheets (each month starts where the last ended), or a whole year.
  const thisMonth = cancunToday().slice(0, 7);
  const { busy, error, run } = useRun();
  const first = all.flatMap((b) => b.lines.map((l) => l.date.slice(0, 7))).filter(Boolean).sort()[0] ?? thisMonth;
  const months: string[] = [];
  for (let m = thisMonth; m >= first; m = prevMonth(m)) months.push(m);
  const years = [...new Set(months.map((m) => m.slice(0, 4)))];
  const [year, setYear] = useState(thisMonth); // a month "2026-11", a year "2026", or "open" (since last agreed)
  const isOpen = year === "open";
  const isYear = /^\d{4}$/.test(year);
  const span = isOpen ? "agreed" : isYear ? "year" : "month";
  const [open, setOpen] = useState<string | null>(null);
  const current = isOpen || year === thisMonth || year === thisMonth.slice(0, 4);
  const periodName = isOpen ? "open account" : isYear ? year : monthLabel(year);

  const owedToUs = all.filter((b) => b.balance > 0).reduce((s, b) => s + b.balance, 0);
  const weOwe = all.filter((b) => b.balance < 0).reduce((s, b) => s - b.balance, 0);
  const list = all
    .map((b) => ({ b, st: periodStatement(b, year) }))
    .sort((x, y) => Math.abs(y.st.carried) - Math.abs(x.st.carried));
  const owe = (n: number) =>
    n === 0 ? <span className="text-sage">settled</span> : n > 0 ? <span className="text-forest">owes you {mx(n)}</span> : <span className="text-terracotta">you owe {mx(-n)}</span>;

  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Stat label="Partners owe you (today)" value={mx(owedToUs)} />
        <Stat label="You owe partners (today)" value={mx(weOwe)} bad={weOwe > 0} />
      </div>
      <Box
        title={`Balances by partner — ${isOpen ? "open account (since last agreed)" : periodName}`}
        desc="Only services that have happened count; upcoming ones are listed under the balance. They owe you: their guests' transfers and services (TutCasa), or your profit when a client paid them directly (cash, their card terminal). You owe them: their cost when a client paid you (Stripe, PayPal, Wise) and the commission they earned. At the end of each month, send the statement to the partner and click “Mark agreed” once they confirm — that month is then locked and the next one starts from the agreed number."
        right={
          <select value={year} onChange={(e) => { setYear(e.target.value); setOpen(null); }} aria-label="Month or year" className="rounded-full border border-sand bg-white px-4 py-2 text-[13px] text-ink outline-none focus:border-forest">
            <option value="open">Open account — since last agreed</option>
            <optgroup label="Month">{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</optgroup>
            <optgroup label="Whole year">{years.map((y) => <option key={y} value={y}>{y} — whole year</option>)}</optgroup>
          </select>
        }
      >
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead>
              <tr>
                {["Partner", isOpen ? "Last agreed" : `From last ${span}`, "They owe you", "You owe them", "They paid you", "You paid them", current ? "Balance now" : `End of ${span}`, "Agreed", ""].map((h, i) => (
                  <th key={h + i} className={`${th} ${i > 0 ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map(({ b, st }) => (
                <Fragment key={b.name}>
                  <tr>
                    <td className={`${td} font-semibold`}>
                      <button className="text-left hover:text-forest" onClick={() => setOpen(open === b.name ? null : b.name)} aria-expanded={open === b.name}>
                        {open === b.name ? "▾" : "▸"} {b.name}
                      </button>
                      {!b.partnerId && <span className="ml-1.5 text-[10.5px] font-normal text-sage">(not in Partners)</span>}
                      {b.agreed && b.drift !== 0 && (
                        <span className="mt-0.5 block max-w-[260px] whitespace-normal text-[11px] font-normal text-terracotta">
                          Records inside the agreed period changed by {b.drift > 0 ? "+" : "−"}{mx(Math.abs(b.drift))} since you agreed. The agreed number still counts — if the change is real, add an adjustment.
                        </span>
                      )}
                    </td>
                    <td className={tdr}>{owe(st.broughtForward)}</td>
                    <td className={tdr}>{st.owesUs ? mx(st.owesUs) : "—"}</td>
                    <td className={tdr}>{st.weOwe ? mx(st.weOwe) : "—"}</td>
                    <td className={tdr}>{st.theyPaid ? mx(st.theyPaid) : "—"}</td>
                    <td className={tdr}>{st.wePaid ? mx(st.wePaid) : "—"}</td>
                    <td className={`${tdr} font-semibold`}>
                      {owe(st.carried)}
                      {current && b.upcoming.length > 0 && (() => {
                        const up = b.upcoming.reduce((s, l) => s + l.amount, 0);
                        const advance = st.carried < 0 && up > 0 ? Math.min(-st.carried, up) : 0;
                        return (
                          <span className="mt-0.5 block text-[11.5px] font-normal text-sage">
                            {advance > 0 && <>includes {mx(advance)} they paid in advance · </>}
                            {b.upcoming.length} upcoming ({up > 0 ? "+" : "−"}{mx(Math.abs(up))}) → after: {owe(st.carried + up)}
                          </span>
                        );
                      })()}
                    </td>
                    <td className={`${td} text-[12px]`}>
                      {(() => {
                        if (isYear || isOpen) return null;
                        const close = book.closes.find((c) => c.month === year && matchPartner(c.partner, partners)?.name === (matchPartner(b.name, partners)?.name ?? c.partner));
                        if (close)
                          return (
                            <span className="text-forest">
                              ✓ Agreed {dayLabel(close.agreedOn)}{" "}
                              <button className="ml-1 text-sage underline underline-offset-2 hover:text-terracotta" disabled={busy} onClick={() => confirm(`Reopen ${monthLabel(year)} with ${b.name}? It will no longer be locked.`) && run(() => bookDelete("closes", close.id))}>
                                reopen
                              </button>
                            </span>
                          );
                        if (b.agreed && year <= b.agreed.month) return <span className="text-sage">🔒 locked</span>;
                        if (year >= thisMonth) return <span className="text-sage">month still open</span>;
                        return (
                          <button
                            className="font-semibold text-forest underline underline-offset-2"
                            disabled={busy}
                            onClick={() =>
                              confirm(`${b.name} agreed that at the end of ${monthLabel(year)} ${st.carried === 0 ? "nobody owes anything" : st.carried > 0 ? `they owe you ${mx(st.carried)}` : `you owe them ${mx(-st.carried)}`}?\n\nThis locks ${monthLabel(year)} and everything before it for ${b.name}.`) &&
                              run(() => bookAdd("closes", { partner: b.name, month: year, balance: st.carried, agreedOn: today(), note: "" }))
                            }
                          >
                            Mark agreed
                          </button>
                        );
                      })()}
                    </td>
                    <td className={`${td} whitespace-nowrap text-[12px]`}>
                      {current && b.balance !== 0 && (
                        <button
                          className="mr-3 font-semibold text-forest underline underline-offset-2"
                          onClick={() => onSettle({ partner: b.name, direction: b.balance > 0 ? "received" : "made", amount: Math.abs(b.balance), kind: "settlement" })}
                        >
                          Settle…
                        </button>
                      )}
                      <span className="text-sage">Share: </span>
                      <a
                        className="font-semibold text-forest underline underline-offset-2"
                        href={`/admin-print/statement?partner=${encodeURIComponent(b.name)}&period=${year}`}
                        target="_blank"
                        rel="noopener"
                        title={`${b.name}'s statement for the ${periodName}, ready to save as PDF`}
                      >
                        PDF
                      </a>
                      {" · "}
                      <button className="font-semibold text-forest underline underline-offset-2" onClick={() => downloadStatement(b, year, isOpen ? (b.agreed ? `since ${monthLabel(b.agreed.month)} (agreed)` : "whole account") : periodName)}>
                        Excel
                      </button>
                    </td>
                  </tr>
                  {open === b.name && (
                    <tr>
                      <td colSpan={9} className="border-b border-sand bg-cream/60 px-3 py-3">
                        <BalanceLines start={st.broughtForward} lines={st.lines} span={span} upcoming={current ? b.upcoming : []} agreed={st.afterClose && b.agreed ? `agreed with ${b.name} for ${monthLabel(b.agreed.month)}` : ""} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] text-sage">
          Each month starts with what was owed at the end of the month before — after you mark a month agreed, from the agreed number. Bookings keep the cost and commission they had when they happened, so changing the cost table later never rewrites old months. Mistakes found later go in as an adjustment (Payments → For: Adjustment) with the reason.
        </p>
        {error && <p className="mt-2 text-[12px] font-medium text-terracotta">{error}</p>}
      </Box>
    </>
  );
}

const prevMonth = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`;
};

/** Everything behind one partner's balance, with the running total. */
const SECTION: Record<BalanceLine["section"], [string, string]> = {
  theyOwe: ["They owe us", "bg-forest/10 text-forest"],
  theirCost: ["Their cost", "bg-terracotta/10 text-terracotta"],
  commission: ["Commission", "bg-terracotta/10 text-terracotta"],
  payment: ["Payment", "bg-sand text-ink"],
  adjustment: ["Adjustment", "bg-amber-100 text-amber-800"],
};

function BalanceLines({ start, lines, span, upcoming, agreed }: { start: number; lines: BalanceLine[]; span: string; upcoming: BalanceLine[]; agreed: string }) {
  let run = start;
  const subtotals = (Object.keys(SECTION) as BalanceLine["section"][])
    .map((k) => [k, lines.filter((l) => l.section === k).reduce((s, l) => s + l.amount, 0)] as const)
    .filter(([, v]) => v !== 0);
  const say = (n: number) => (n > 0 ? `owes you ${mx(n)}` : n < 0 ? `you owe ${mx(-n)}` : "settled");
  return (
    <table className="min-w-full border-collapse text-[12.5px]">
      <thead>
        <tr>{["Date", "Kind", "What", "Effect", "Balance after"].map((h, i) => <th key={h} className={`${th} ${i > 2 ? "text-right" : ""}`}>{h}</th>)}</tr>
      </thead>
      <tbody>
        <tr>
          <td className={td} />
          <td className={td} />
          <td className={`${td} text-sage`}>{span === "agreed" ? (agreed ? "Last agreed balance" : "Start of the account") : `From last ${span}`}{agreed ? ` (${agreed})` : ""}</td>
          <td className={tdr} />
          <td className={tdr}>{say(start)}</td>
        </tr>
        {lines.length === 0 && (
          <tr><td className={td} /><td className={`${td} italic text-sage`} colSpan={4}>Nothing yet.</td></tr>
        )}
        {lines.map((l, i) => {
          run += l.amount;
          return (
            <tr key={i}>
              <td className={`${td} whitespace-nowrap`}>{l.date}</td>
              <td className={td}><span className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${SECTION[l.section][1]}`}>{SECTION[l.section][0]}</span></td>
              <td className={`${td} whitespace-normal`}>{l.label}</td>
              <td className={`${tdr} ${l.amount < 0 ? "text-terracotta" : "text-forest"}`}>{l.amount > 0 ? "+" : "−"}{mx(Math.abs(l.amount))}</td>
              <td className={tdr}>{say(run)}</td>
            </tr>
          );
        })}
        {upcoming.map((l, i) => (
          <tr key={`u${i}`} className="text-sage">
            <td className={`${td} whitespace-nowrap`}>{l.date}</td>
            <td className={td}>Upcoming</td>
            <td className={`${td} whitespace-normal`}>{l.label}</td>
            <td className={tdr}>({l.amount > 0 ? "+" : "−"}{mx(Math.abs(l.amount))})</td>
            <td className={`${tdr} italic`}>counts after it happens</td>
          </tr>
        ))}
        {subtotals.length > 0 && (
          <tr>
            <td className={td} />
            <td className={`${td} whitespace-normal text-[11.5px] text-sage`} colSpan={4}>
              This {span === "agreed" ? "period" : span}: {subtotals.map(([k, v]) => `${SECTION[k][0]} ${v > 0 ? "+" : "−"}${mx(Math.abs(v))}`).join(" · ")}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

/* ── Tab 0: where we stand (all partners + cash flow) ──────────────────── */

function OverviewTab({ rows, book, partners }: { rows: AcctRow[]; book: Book; partners: Partner[] }) {
  const now = cancunToday();
  const all = buildBalances(rows, book.payments, partners, now, book.closes).filter((b) => b.partnerId || b.lines.length || b.upcoming.length);
  const sumL = (ls: BalanceLine[]) => ls.reduce((s, l) => s + l.amount, 0);
  const owedToUs = all.filter((b) => b.balance > 0).reduce((s, b) => s + b.balance, 0);
  const weOwe = all.filter((b) => b.balance < 0).reduce((s, b) => s - b.balance, 0);
  const owe = (n: number) =>
    n === 0 ? <span className="text-sage">settled</span> : n > 0 ? <span className="text-forest">owes you {mx(n)}</span> : <span className="text-terracotta">you owe {mx(-n)}</span>;

  // Cash flow = money that actually moved. A booking a partner collected only
  // shows up when that partner pays you.
  const isUs = (n: string) => !n.trim() || /^amanah/i.test(n.trim());
  type Cash = { clients: number; partnersIn: number; partnersOut: number; bought: number; expenses: number };
  const flow = new Map<string, Cash>();
  const at = (d: string) => {
    const m = d.slice(0, 7);
    if (!flow.has(m)) flow.set(m, { clients: 0, partnersIn: 0, partnersOut: 0, bought: 0, expenses: 0 });
    return flow.get(m)!;
  };
  for (const r of rows) {
    const paid = r.paidOn ?? r.date;
    if (isUs(r.collectedBy) && r.charged && paid <= now) at(paid).clients += r.charged - r.fee;
    if (r.date > now) continue;
    if (r.parts?.length) r.parts.filter((x) => isUs(x.partner)).forEach((x) => (at(r.date).bought += x.cost));
    else if (isUs(r.provider) && r.cost) at(r.date).bought += r.cost;
  }
  for (const p of book.payments) {
    if (p.kind === "adjustment" || p.date > now) continue;
    if (p.direction === "received") at(p.date).partnersIn += p.amount;
    else at(p.date).partnersOut += p.amount;
  }
  for (const e of book.expenses) if (e.date <= now) at(e.date).expenses += e.amount;
  let running = 0;
  const months = [...flow.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([m, c]) => {
      const net = c.clients + c.partnersIn - c.partnersOut - c.bought - c.expenses;
      running += net;
      return { m, ...c, net, running };
    });
  const year = now.slice(0, 4);
  const yearNet = months.filter((x) => x.m.startsWith(year)).reduce((s, x) => s + x.net, 0);

  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Partners owe you" value={mx(owedToUs)} hint="services that happened" />
        <Stat label="You owe partners" value={mx(weOwe)} bad={weOwe > 0} hint="services that happened" />
        <Stat label="Net with partners" value={mx(owedToUs - weOwe)} bad={owedToUs - weOwe < 0} hint={owedToUs - weOwe >= 0 ? "in your favour" : "you owe more than you're owed"} />
        <Stat label={`Cash flow ${year}`} value={mx(yearNet)} bad={yearNet < 0} hint="money in − money out" />
      </div>

      <Box
        title="Balance with every partner"
        right={
          <button
            className={btnGhost}
            onClick={() => {
              const lines: unknown[][] = [
                [`Amanah Vacations — where we stand on ${now} (MXN; + = they owe us, − = we owe them)`],
                [],
                ["PARTNERS"],
                ["Partner", "Balance today", "Booked, not done yet", "After those", "Last agreed month"],
                ...all.map((b) => [b.name, b.balance, sumL(b.upcoming), b.balance + sumL(b.upcoming), b.agreed?.month ?? ""]),
                ["All partners", owedToUs - weOwe, all.reduce((s, b) => s + sumL(b.upcoming), 0), all.reduce((s, b) => s + b.balance + sumL(b.upcoming), 0)],
                [],
                ["CASH FLOW BY MONTH"],
                ["Month", "Clients paid us", "Partners paid us", "We paid partners", "Bought ourselves", "Business expenses", "Net this month", "Running total"],
                ...months.map((x) => [x.m, x.clients, x.partnersIn, -x.partnersOut, -x.bought, -x.expenses, x.net, x.running]),
                [],
                ["Cash flow so far", running],
                ["Net with partners", owedToUs - weOwe],
                ["Where we stand overall", running + owedToUs - weOwe],
              ];
              saveCsv(`Amanah where we stand ${now}.csv`, lines);
            }}
          >
            Download (Excel)
          </button>
        }
        desc="Today's balance (only services that happened), what's booked and not done yet, and where each partner lands once those happen. Open “Who owes whom” for the full statement of one partner.">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead>
              <tr>{["Partner", "Balance today", "Booked, not done yet", "After those", "Last agreed"].map((h, i) => <th key={h} className={`${th} ${i ? "text-right" : ""}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {[...all].sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)).map((b) => {
                const up = sumL(b.upcoming);
                return (
                  <tr key={b.name}>
                    <td className={`${td} font-semibold`}>{b.name}</td>
                    <td className={tdr}>{owe(b.balance)}</td>
                    <td className={tdr}>{b.upcoming.length ? `${b.upcoming.length} · ${up > 0 ? "+" : "−"}${mx(Math.abs(up))}` : "—"}</td>
                    <td className={`${tdr} font-semibold`}>{owe(b.balance + up)}</td>
                    <td className={tdr}>{b.agreed ? `${monthLabel(b.agreed.month)} (${dayLabel(b.agreed.agreedOn)})` : <span className="text-sage">not yet</span>}</td>
                  </tr>
                );
              })}
              <tr className="bg-cream/60">
                <td className={`${td} font-semibold`}>All partners</td>
                <td className={`${tdr} font-semibold`}>{owe(owedToUs - weOwe)}</td>
                <td className={tdr}>{mx(all.reduce((s, b) => s + sumL(b.upcoming), 0))}</td>
                <td className={`${tdr} font-semibold`}>{owe(all.reduce((s, b) => s + b.balance + sumL(b.upcoming), 0))}</td>
                <td className={td} />
              </tr>
            </tbody>
          </table>
        </div>
      </Box>

      <Box
        title="Cash flow by month"
        desc="Money that actually came in and went out. Clients who paid you (Stripe, PayPal, Wise, bank, your cash) count the day they paid, after Stripe/PayPal fees. Money a partner collected only counts when the partner pays you. “Bought ourselves” = costs you paid directly (park tickets, the chef, Amanah's part of packages) on the service date."
      >
        {months.length === 0 ? (
          <p className="text-[13px] italic text-sage">Nothing yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr>
                  {["Month", "Clients paid you", "Partners paid you", "You paid partners", "Bought ourselves", "Business expenses", "Net this month", "Running total"].map((h, i) => (
                    <th key={h} className={`${th} ${i ? "text-right" : ""}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {months.map((x) => (
                  <tr key={x.m}>
                    <td className={`${td} font-medium`}>{monthLabel(x.m)}</td>
                    <td className={tdr}>{x.clients ? mx(x.clients) : "—"}</td>
                    <td className={tdr}>{x.partnersIn ? mx(x.partnersIn) : "—"}</td>
                    <td className={`${tdr} ${x.partnersOut ? "text-terracotta" : ""}`}>{x.partnersOut ? `−${mx(x.partnersOut)}` : "—"}</td>
                    <td className={`${tdr} ${x.bought ? "text-terracotta" : ""}`}>{x.bought ? `−${mx(x.bought)}` : "—"}</td>
                    <td className={`${tdr} ${x.expenses ? "text-terracotta" : ""}`}>{x.expenses ? `−${mx(x.expenses)}` : "—"}</td>
                    <td className={`${tdr} font-semibold ${neg(x.net)}`}>{mx(x.net)}</td>
                    <td className={`${tdr} ${neg(x.running)}`}>{mx(x.running)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-[12px] text-sage">
          Where you stand overall today: cash flow so far {mx(running)} {owedToUs - weOwe >= 0 ? "+" : "−"} {mx(Math.abs(owedToUs - weOwe))} {owedToUs - weOwe >= 0 ? "partners still owe you" : "you still owe partners"} = <strong className="text-ink">{mx(running + owedToUs - weOwe)}</strong>.
        </p>
      </Box>
    </>
  );
}

/* ── Tab 3: payments received / made ──────────────────────────────────── */

function PaymentsTab({ book, partners, partnerNames, draft, receiptUrls }: { book: Book; partners: Partner[]; partnerNames: string[]; draft: Partial<Payment> | null; receiptUrls: Record<string, string> }) {
  const blank: Omit<Payment, "id"> = {
    date: today(), partner: partnerNames[0] ?? "", direction: "received", kind: "settlement", method: "Bank transfer", amount: 0, note: "",
    ...(draft ?? {}),
  };
  const [f, setF] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const set = (k: keyof typeof f, v: string | number) => setF((p) => ({ ...p, [k]: v }));
  const { busy, error, run } = useRun();
  const reset = () => {
    setEditId(null);
    setF({ ...blank, partner: f.partner, amount: 0, note: "", receipt: undefined });
  };
  const list = [...book.payments].sort((a, b) => b.date.localeCompare(a.date));
  const money = list.filter((p) => p.kind !== "adjustment");
  const inTotal = money.filter((p) => p.direction === "received").reduce((s, p) => s + p.amount, 0);
  const outTotal = money.filter((p) => p.direction === "made").reduce((s, p) => s + p.amount, 0);
  const adj = f.kind === "adjustment";

  return (
    <>
      <Box title={editId ? "Edit payment" : "Record a payment"} desc="Money a partner paid you (e.g. TutCasa paying for transfers) or money you paid a partner (a driver's cost, a commission). Found a mistake? Never change a real payment — choose For: Adjustment and write the reason.">
        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-7">
          <div><span className={labelCls}>Date</span><input type="date" className={inputCls} value={f.date} onChange={(e) => set("date", e.target.value)} /></div>
          <div>
            <span className={labelCls}>Partner</span>
            <input list="pay-partners" className={inputCls} value={f.partner} onChange={(e) => set("partner", e.target.value)} />
            <datalist id="pay-partners">{partnerNames.map((n) => <option key={n} value={n} />)}</datalist>
          </div>
          <div>
            <span className={labelCls}>Direction</span>
            <select className={inputCls} value={f.direction} onChange={(e) => set("direction", e.target.value)}>
              <option value="received">{adj ? "We owe them more" : "They paid us"}</option>
              <option value="made">{adj ? "They owe us more" : "We paid them"}</option>
            </select>
          </div>
          <div>
            <span className={labelCls}>For</span>
            <select className={inputCls} value={f.kind} onChange={(e) => set("kind", e.target.value)}>
              <option value="settlement">Services / balance</option>
              <option value="commission">Commission</option>
              <option value="adjustment">Adjustment (correction, no money)</option>
            </select>
          </div>
          <div>
            <span className={labelCls}>Method</span>
            <select className={inputCls} value={f.method} onChange={(e) => set("method", e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div><span className={labelCls}>Amount (MXN)</span><input type="number" className={inputCls} value={f.amount || ""} onChange={(e) => set("amount", Number(e.target.value) || 0)} /></div>
          <div><span className={labelCls}>{adj ? "Reason (required)" : "Note"}</span><input className={inputCls} value={f.note} onChange={(e) => set("note", e.target.value)} /></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {f.receipt ? <span className="text-[12px] text-forest">Receipt attached ✓</span> : <ReceiptPicker onUploaded={(path) => set("receipt", path)} />}
          <button
            className={btn}
            disabled={busy || !f.partner.trim() || !(f.amount > 0) || (adj && !f.note.trim())}
            onClick={() => {
              const { id: _id, ...data } = f as Payment;
              run(() => (editId ? bookUpdate("payments", editId, data) : bookAdd("payments", data)), reset);
            }}
          >
            {busy ? "Saving…" : editId ? "Save changes" : adj ? "Record adjustment" : "Record payment"}
          </button>
          {editId && <button className={btnGhost} onClick={reset}>Cancel</button>}
          {error && <span className="text-[12px] font-medium text-terracotta">{error}</span>}
        </div>
      </Box>

      <Box title="All payments" right={<div className="text-[12.5px] text-sage">In {mx(inTotal)} · Out {mx(outTotal)}</div>}>
        {list.length === 0 ? (
          <p className="text-[13px] italic text-sage">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr>{["", "Date", "Partner", "", "For", "Method", "Amount", "Note", "Receipt"].map((h, i) => <th key={i} className={`${th} ${h === "Amount" ? "text-right" : ""}`}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id} className={editId === p.id ? "bg-gold/10" : ""}>
                    <td className={`${td} whitespace-nowrap`}>
                      {isLocked(book.closes, p.partner, p.date, partners) ? (
                        <span className="text-[12px] text-sage" title="This month is agreed with the partner — corrections go in as an adjustment">🔒 agreed</span>
                      ) : (
                        <>
                          <button className="mr-3 rounded-full border border-forest px-2.5 py-0.5 text-[12px] font-semibold text-forest hover:bg-forest hover:text-white" onClick={() => { setEditId(p.id); setF({ ...p }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                            Edit
                          </button>
                          <button className="rounded-full border border-sand px-2.5 py-0.5 text-[12px] text-sage hover:border-terracotta hover:text-terracotta" disabled={busy} onClick={() => confirm(`Delete this payment?\n\n${p.date} · ${p.partner} · ${mx(p.amount)}`) && run(() => bookDelete("payments", p.id))}>
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{p.date}</td>
                    <td className={`${td} font-medium`}>{p.partner}</td>
                    <td className={td}>
                      {p.kind === "adjustment" ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-800">ADJ</span>
                      ) : (
                        <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${p.direction === "received" ? "bg-forest/10 text-forest" : "bg-terracotta/10 text-terracotta"}`}>
                          {p.direction === "received" ? "IN" : "OUT"}
                        </span>
                      )}
                    </td>
                    <td className={td}>
                      {p.kind === "adjustment" ? (p.direction === "made" ? "Adjustment: they owe more" : "Adjustment: we owe more") : p.kind === "commission" ? "Commission" : "Services"}
                    </td>
                    <td className={td}>{p.method}</td>
                    <td className={tdr}>{mx(p.amount)}</td>
                    <td className={`${td} min-w-[220px] whitespace-normal text-sage`}>{p.note}</td>
                    <td className={td}>
                      {p.receipt ? (
                        <ReceiptLink path={p.receipt} urls={receiptUrls} />
                      ) : (
                        <ReceiptPicker label="Attach" onUploaded={(path) => run(() => bookUpdate("payments", p.id, { receipt: path }))} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Box>
    </>
  );
}

/* ── Tab 4: commissions owed to affiliates ────────────────────────────── */

function CommissionsTab({ rows, book, partners }: { rows: AcctRow[]; book: Book; partners: Partner[] }) {
  const affiliates = partners.filter((p) => p.affiliate);
  const [open, setOpen] = useState<string | null>(null); // "<affiliate>|<month>": that month's bookings shown
  return (
    <>
      {affiliates.length === 0 && <Box><p className="text-[13px] text-sage">No affiliates yet — add one in Partners &amp; Affiliates.</p></Box>}
      {affiliates.map((a) => {
        const earnedRows = rows.filter((r) => r.affiliate === a.name && r.commission);
        const paidRows = book.payments.filter((p) => p.kind === "commission" && p.direction === "made" && matchPartner(p.partner, partners)?.id === a.id);
        const months = [...new Set([...earnedRows.map((r) => r.date.slice(0, 7)), ...paidRows.map((p) => p.date.slice(0, 7))])].sort();
        let running = 0;
        const table = months.map((m) => {
          const earned = earnedRows.filter((r) => r.date.startsWith(m)).reduce((s, r) => s + r.commission, 0);
          const paid = paidRows.filter((p) => p.date.startsWith(m)).reduce((s, p) => s + p.amount, 0);
          running += earned - paid;
          return { m, earned, paid, running };
        });
        return (
          <Box
            key={a.id}
            title={`${a.name} — commission`}
            desc={`${a.commissionPct}% on tours, packages and parks${a.commissionPctGroup ? ` (${a.commissionPctGroup}% from ${a.commissionGroupFrom} people)` : ""}. This is the detail only: the commission is already counted in ${a.name}'s balance in “Who owes whom” — settle it there, together with everything else, so it's never paid twice.`}
            right={<Stat label="Earned, not sent yet" value={mx(running)} hint={`already inside ${a.name}'s balance`} />}
          >
            {table.length === 0 ? (
              <p className="text-[13px] italic text-sage">Nothing yet.</p>
            ) : (
              <table className="min-w-full border-collapse">
                <thead><tr>{["Month", "Bookings", "Earned", "Sent", "Not sent yet (in the balance)"].map((h, i) => <th key={h} className={`${th} ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {[...table].reverse().map((t) => {
                    const k = `${a.id}|${t.m}`;
                    const mrows = earnedRows.filter((r) => r.date.startsWith(t.m));
                    return (
                      <Fragment key={t.m}>
                        <tr>
                          <td className={`${td} font-medium`}>
                            {mrows.length ? (
                              <button className="hover:text-forest" onClick={() => setOpen(open === k ? null : k)} aria-expanded={open === k}>
                                {open === k ? "▾" : "▸"} {monthLabel(t.m)}
                              </button>
                            ) : (
                              <span className="pl-4">{monthLabel(t.m)}</span>
                            )}
                          </td>
                          <td className={tdr}>{mrows.length || "—"}</td>
                          <td className={tdr}>{t.earned ? mx(t.earned) : "—"}</td>
                          <td className={tdr}>{t.paid ? mx(t.paid) : "—"}</td>
                          <td className={`${tdr} font-semibold`}>{mx(t.running)}</td>
                        </tr>
                        {open === k && (
                          <tr>
                            <td colSpan={5} className="border-b border-sand bg-cream/60 px-3 py-2">
                              <table className="min-w-full border-collapse text-[12.5px]">
                                <tbody>
                                  {mrows.map((r) => (
                                    <tr key={r.key}>
                                      <td className={td}>{dayLabel(r.date)}</td>
                                      <td className={td}>{r.name}</td>
                                      <td className={td}>{r.description}</td>
                                      <td className={tdr}>{r.people} ppl</td>
                                      <td className={tdr}>{mx(r.charged)}</td>
                                      <td className={`${tdr} font-semibold`}>{mx(r.commission)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Box>
        );
      })}
    </>
  );
}

/* ── Tab 5: year summary ──────────────────────────────────────────────── */

function Breakdown({ title, rows, tax, by }: { title: string; rows: AcctRow[]; tax: Tax; by: (r: AcctRow) => string }) {
  const map = new Map<string, AcctRow[]>();
  rows.forEach((r) => {
    const k = by(r) || "Unknown";
    map.set(k, [...(map.get(k) ?? []), r]);
  });
  const lines = [...map.entries()]
    .map(([k, rs]) => ({ k, n: rs.length, groups: new Set(rs.map((r) => r.groupId)).size, ...totals(rs, tax) }))
    .sort((a, b) => b.charged - a.charged);
  return (
    <div className="rounded-xl border border-sand p-3">
      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[1.5px] text-terracotta">{title}</div>
      <table className="min-w-full border-collapse">
        <thead><tr>{["", "Services", "Charged", "Net profit"].map((h, i) => <th key={i} className={`${th} ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.k}>
              <td className={td}>{l.k}</td>
              <td className={tdr}>{l.n}</td>
              <td className={tdr}>{mx(l.charged)}</td>
              <td className={`${tdr} ${neg(l.net)}`}>{mx(l.net)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function YearTab({ rows, book, partners, rate }: { rows: AcctRow[]; book: Book; partners: Partner[]; rate: number }) {
  const years = bookYears(rows, today());
  const [year, setYear] = useState(today().slice(0, 4));
  const [chFrom, setChFrom] = useState("");
  const [chRate, setChRate] = useState("");
  const { busy, run } = useRun();
  const tax = bookTax(book);
  const yr = rows.filter((r) => r.date.startsWith(year));
  const t = totals(yr, tax);
  const expenses = book.expenses.filter((e) => e.date.startsWith(year)).sort((a, b) => a.date.localeCompare(b.date));
  const expTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const sold = salesSummary(yr, today()); // same counting as the dashboard and Profits
  const fxRows = yr.filter((r) => r.quoted !== undefined);
  const fxGain = fxRows.reduce((s, r) => s + r.charged - (r.quoted ?? 0), 0);
  const groups = sold.customers;
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select value={year} onChange={(e) => setYear(e.target.value)} className="rounded-full border border-sand bg-white px-4 py-2 text-[13.5px] font-semibold text-ink outline-none">
          {years.map((y) => <option key={y}>{y}</option>)}
        </select>
        <button className={btnGhost} onClick={() => downloadCsv(`amanah-accounting-${year}.csv`, yr, book, year, tax, rate)}>
          Download the year for my accountant (Excel)
        </button>
        <div className="ml-auto text-right text-[12.5px] text-sage">
          <div>
            Tax: <strong className="text-ink">{taxLabel(tax)}</strong> — each booking uses the rate of its service date
            {(book.taxChanges ?? []).map((c) => (
              <button
                key={c.from}
                className="ml-2 text-[11.5px] underline underline-offset-2 hover:text-terracotta"
                disabled={busy}
                onClick={() => confirm(`Remove the change to ${c.rate}% from ${c.from}?`) && run(() => setTaxChanges((book.taxChanges ?? []).filter((x) => x.from !== c.from)))}
              >
                remove {c.from}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-1.5">
            New rate from
            <input type="date" value={chFrom} onChange={(e) => setChFrom(e.target.value)} className="rounded-lg border-[1.5px] border-sand bg-white px-2 py-1 text-[12.5px] text-ink outline-none focus:border-forest" />
            <input type="number" min={0} max={100} value={chRate} onChange={(e) => setChRate(e.target.value)} placeholder="%" className="w-16 rounded-lg border-[1.5px] border-sand bg-white px-2 py-1 text-right text-[12.5px] text-ink outline-none focus:border-forest" />%
            <button
              className={btnGhost}
              disabled={busy || !chFrom || chRate === ""}
              onClick={() =>
                run(() => setTaxChanges([...(book.taxChanges ?? []).filter((x) => x.from !== chFrom), { from: chFrom, rate: Number(chRate) }]), () => {
                  setChFrom("");
                  setChRate("");
                })
              }
            >
              Save
            </button>
          </div>
        </div>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Clients / bookings" value={`${groups} / ${sold.bookings}`} hint={groups ? `${(sold.bookings / groups).toFixed(1)} bookings per client · ${sold.upcoming} upcoming` : undefined} />
        <Stat label="Revenue" value={mx(t.charged)} hint={`${usd(t.charged, rate)}${groups ? ` · ${mx(t.charged / groups)} avg per group` : ""}`} />
        <Stat label="Our cost" value={mx(t.cost)} />
        <Stat label="Fees + commission" value={mx(t.fee + t.commission)} />
        <Stat label="Profit before expenses" value={mx(t.net)} hint={`${usd(t.net, rate)} · ${pct(t.charged ? t.net / t.charged : null)} margin`} bad={t.net < 0} />
        <Stat label="Profit after expenses" value={mx(t.afterTax - expTotal)} hint={`expenses ${mx(expTotal)}${t.tax ? ` · tax ${mx(t.tax)}` : ""}`} bad={t.afterTax - expTotal < 0} />
      </div>
      {fxRows.length > 0 && (
        <p className="-mt-2 mb-5 text-[12.5px] text-sage">
          Exchange-rate {fxGain >= 0 ? "gain" : "loss"} on Stripe payments in {year}:{" "}
          <strong className={fxGain >= 0 ? "text-forest" : "text-terracotta"}>{fxGain >= 0 ? "+" : "−"}{mx(Math.abs(fxGain))}</strong>{" "}
          on {fxRows.length} payment{fxRows.length !== 1 ? "s" : ""} — already inside Revenue (Stripe converts at its own rate, you quote at yours).
        </p>
      )}

      <Box title={`${year} month by month`}>
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead>
              <tr>
                {["Month", "Groups", "Services", "Revenue", "Revenue USD", "Our cost", "Profit before comm.", "Fees", "Commission", "Net profit", "Tax", "Profit after tax", "After tax USD", "Margin before comm.", "Margin after tax"].map((h, i) => (
                  <th key={h} className={`${th} ${i ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((m) => {
                const rs = yr.filter((r) => r.date.startsWith(m));
                const mt = totals(rs, tax);
                return (
                  <tr key={m} className={rs.length ? "" : "text-sage"}>
                    <td className={td}>{monthLabel(m)}</td>
                    <td className={tdr}>{new Set(rs.map((r) => r.groupId)).size || "—"}</td>
                    <td className={tdr}>{rs.length || "—"}</td>
                    <td className={tdr}>{mt.charged ? mx(mt.charged) : "—"}</td>
                    <td className={`${tdr} text-sage`}>{mt.charged ? usd(mt.charged, rate) : "—"}</td>
                    <td className={tdr}>{mt.cost ? mx(mt.cost) : "—"}</td>
                    <td className={`${tdr} ${neg(mt.gross)}`}>{rs.length ? mx(mt.gross) : "—"}</td>
                    <td className={tdr}>{mt.fee ? mx(mt.fee) : "—"}</td>
                    <td className={tdr}>{mt.commission ? mx(mt.commission) : "—"}</td>
                    <td className={`${tdr} font-semibold ${neg(mt.net)}`}>{rs.length ? mx(mt.net) : "—"}</td>
                    <td className={tdr}>{mt.tax ? mx(mt.tax) : "—"}</td>
                    <td className={`${tdr} ${neg(mt.afterTax)}`}>{rs.length ? mx(mt.afterTax) : "—"}</td>
                    <td className={`${tdr} text-sage`}>{rs.length ? usd(mt.afterTax, rate) : "—"}</td>
                    <td className={tdr}>{pct(mt.charged ? mt.gross / mt.charged : null)}</td>
                    <td className={tdr}>{pct(mt.charged ? mt.afterTax / mt.charged : null)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-cream/60 font-semibold">
                <td className={td}>Total</td>
                <td className={tdr}>{groups}</td>
                <td className={tdr}>{yr.length}</td>
                <td className={tdr}>{mx(t.charged)}</td>
                <td className={tdr}>{usd(t.charged, rate)}</td>
                <td className={tdr}>{mx(t.cost)}</td>
                <td className={`${tdr} ${neg(t.gross)}`}>{mx(t.gross)}</td>
                <td className={tdr}>{mx(t.fee)}</td>
                <td className={tdr}>{mx(t.commission)}</td>
                <td className={`${tdr} ${neg(t.net)}`}>{mx(t.net)}</td>
                <td className={tdr}>{mx(t.tax)}</td>
                <td className={`${tdr} ${neg(t.afterTax)}`}>{mx(t.afterTax)}</td>
                <td className={tdr}>{usd(t.afterTax, rate)}</td>
                <td className={tdr}>{pct(t.charged ? t.gross / t.charged : null)}</td>
                <td className={tdr}>{pct(t.charged ? t.afterTax / t.charged : null)}</td>
              </tr>
              <tr className="font-semibold">
                <td className={td} colSpan={11}>Profit before expenses</td>
                <td className={`${tdr} ${neg(t.net)}`}>{mx(t.net)}</td>
                <td className={tdr}>{usd(t.net, rate)}</td>
                <td className={td} colSpan={2} />
              </tr>
              {t.tax > 0 && (
                <tr>
                  <td className={td} colSpan={11}>Tax</td>
                  <td className={`${tdr} text-terracotta`}>−{mx(t.tax)}</td>
                  <td className={td} colSpan={3} />
                </tr>
              )}
              <tr>
                <td className={td} colSpan={11}>Business expenses ({expenses.length})</td>
                <td className={`${tdr} text-terracotta`}>−{mx(expTotal)}</td>
                <td className={td} colSpan={3} />
              </tr>
              <tr className="font-semibold">
                <td className={td} colSpan={11}>Profit after expenses{t.tax ? " and tax" : ""}</td>
                <td className={`${tdr} ${neg(t.afterTax - expTotal)}`}>{mx(t.afterTax - expTotal)}</td>
                <td className={tdr}>{usd(t.afterTax - expTotal, rate)}</td>
                <td className={td} colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </Box>

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Breakdown title="By service" rows={yr} tax={tax} by={(r) => r.service} />
        <Breakdown title="Where clients came from" rows={yr} tax={tax} by={(r) => r.source} />
        <Breakdown title="By payment method" rows={yr} tax={tax} by={(r) => r.method} />
        <Breakdown title="By country" rows={yr} tax={tax} by={(r) => r.country} />
        <Breakdown title="By provider" rows={yr} tax={tax} by={(r) => matchPartner(r.provider, partners)?.name ?? (!r.provider.trim() || /^amanah/i.test(r.provider.trim()) ? "Amanah (ourselves)" : r.provider)} />
      </div>

      <p className="text-[12.5px] text-sage">Business expenses (RFC, accountant, ads…) are in their own tab and come off the year&apos;s profit above.</p>
    </>
  );
}

/* ── Tab 6: business expenses ─────────────────────────────────────────── */

function downloadExpenses(filename: string, expenses: Book["expenses"], rate: number) {
  const cell = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const lines: unknown[][] = [
    ["Date", "Expense", "Description", "Paid by", "Amount MXN", "Amount USD", ...OWED_PEOPLE.map((p) => `Owed to ${p}`), "Receipt"],
    ...expenses.map((e) => [e.date, e.name, e.description, e.paidBy ?? "", e.amount, expensesUsd([e], rate), ...OWED_PEOPLE.map((p) => owedTo([e], p) || ""), e.receipt ? "yes" : ""]),
    ["TOTAL", "", "", "", total, expensesUsd(expenses, rate), ...OWED_PEOPLE.map((p) => owedTo(expenses, p)), ""],
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map((l) => l.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Amanah pays Maher or Moussa back: full amount by default, or part of it. Not an expense, so profit doesn't move. */
function PaidBack({ book }: { book: Book }) {
  const { busy, error, run } = useRun();
  const [f, setF] = useState<{ person: string; date: string; amount: number; note: string } | null>(null);
  const done = [...(book.repayments ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const owed = (p: string) => owedTo(book.expenses, p, book.repayments);
  return (
    <Box title="Pay back Maher and Moussa" desc="When Amanah gives them back money they spent, record it here and the owed amount goes down. It isn't a new expense, so the profit doesn't change.">
      <div className="flex flex-wrap items-center gap-3">
        {OWED_PEOPLE.map((p) => (
          <button key={p} className={btnGhost} disabled={busy || !(owed(p) > 0)} onClick={() => setF({ person: p, date: today(), amount: owed(p), note: "" })}>
            {owed(p) > 0 ? `${p} was paid back (owed ${mx(owed(p))})` : `${p}: nothing owed`}
          </button>
        ))}
      </div>
      {f && (
        <div className="mt-3 rounded-xl bg-cream/60 p-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <label><span className={labelCls}>Date</span><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
            <label><span className={labelCls}>Paid back to {f.person} (MXN)</span><input type="number" step="0.01" className={inputCls} value={f.amount || ""} onChange={(e) => setF({ ...f, amount: Number(e.target.value) || 0 })} /></label>
            <label><span className={labelCls}>Note</span><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. bank transfer" /></label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button className={btn} disabled={busy || !f.date || !(f.amount > 0) || f.amount > owed(f.person)} onClick={() => run(() => bookAdd("repayments", f), () => setF(null))}>
              {busy ? "Saving…" : `Record: ${f.person} paid back`}
            </button>
            <button className={btnGhost} disabled={busy} onClick={() => setF(null)}>Cancel</button>
            {f.amount > owed(f.person) && <span className="text-[12px] font-medium text-terracotta">Amanah only owes {f.person} {mx(owed(f.person))}.</span>}
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-[12px] font-medium text-terracotta">{error}</p>}
      {done.length > 0 && (
        <ul className="mt-4 space-y-1.5 text-[13px] text-ink">
          {done.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3">
              <span>{r.date} · {r.person} was paid back <strong>{mx(r.amount)}</strong>{r.note ? ` · ${r.note}` : ""}</span>
              <button className="text-[12px] text-sage hover:text-terracotta" disabled={busy} onClick={() => confirm("Delete this pay back? The owed amount goes up again.") && run(() => bookDelete("repayments", r.id))}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}

function ExpensesTab({ book, rate, receiptUrls }: { book: Book; rate: number; receiptUrls: Record<string, string> }) {
  const years = [...new Set([...book.expenses.map((e) => e.date.slice(0, 4)), today().slice(0, 4)])].sort().reverse();
  const [year, setYear] = useState(years[0]);
  const [exp, setExp] = useState<{ date: string; name: string; description: string; amount: number; usd?: number; receipt?: string; paidBy: string }>({ date: today(), name: "", description: "", amount: 0, paidBy: "Amanah" });
  const { busy, error, run } = useRun();
  const list = book.expenses.filter((e) => e.date.startsWith(year)).sort((a, b) => a.date.localeCompare(b.date));
  const total = list.reduce((s, e) => s + e.amount, 0);
  // Newest month first; only that one starts open, the others show their total.
  const months = [...new Set(list.map((e) => e.date.slice(0, 7)))].reverse();
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isOpen = (m: string) => toggled[m] ?? m === months[0];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select value={year} onChange={(e) => setYear(e.target.value)} className="rounded-full border border-sand bg-white px-4 py-2 text-[13.5px] font-semibold text-ink outline-none">
          {years.map((y) => <option key={y}>{y}</option>)}
        </select>
        <button className={btnGhost} disabled={!list.length} onClick={() => downloadExpenses(`amanah-expenses-${year}.csv`, list, rate)}>
          Download expenses (Excel)
        </button>
        <div className="ml-auto flex flex-wrap gap-3">
          <Stat label={`Total ${year}`} value={mx(total)} hint={expUsd(list, rate)} />
          {OWED_PEOPLE.map((p) => <Stat key={p} label={`Owed to ${p}`} value={mx(owedTo(book.expenses, p, book.repayments))} hint="paid from their own money, less paid back" />)}
        </div>
      </div>

      <PaidBack book={book} />

      <Box title="Add an expense" desc="Costs that aren't tied to one client — RFC, accountant, phone, ads, website. They come off the year's profit.">
        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <div><span className={labelCls}>Date</span><input type="date" className={inputCls} value={exp.date} onChange={(e) => setExp({ ...exp, date: e.target.value })} /></div>
          <div><span className={labelCls}>Expense</span><input className={inputCls} value={exp.name} onChange={(e) => setExp({ ...exp, name: e.target.value })} placeholder="e.g. Accountant" /></div>
          <div><span className={labelCls}>Description</span><input className={inputCls} value={exp.description} onChange={(e) => setExp({ ...exp, description: e.target.value })} /></div>
          <div><span className={labelCls}>Amount (MXN)</span><input type="number" className={inputCls} value={exp.amount || ""} onChange={(e) => setExp({ ...exp, amount: Number(e.target.value) || 0 })} /></div>
          <div><span className={labelCls}>USD, if billed in dollars</span><input type="number" step="0.01" className={inputCls} value={exp.usd || ""} onChange={(e) => setExp({ ...exp, usd: Number(e.target.value) || undefined })} placeholder="optional" /></div>
          <div>
            <span className={labelCls}>Paid by</span>
            <select className={inputCls} value={exp.paidBy} onChange={(e) => setExp({ ...exp, paidBy: e.target.value })}>
              {PAYERS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {exp.receipt ? <span className="text-[12px] text-forest">Receipt attached ✓</span> : <ReceiptPicker onUploaded={(path) => setExp({ ...exp, receipt: path })} />}
          <button
            className={btn}
            disabled={busy || !exp.name.trim() || !(exp.amount > 0)}
            onClick={() => run(() => bookAdd("expenses", exp), () => setExp({ date: today(), name: "", description: "", amount: 0, paidBy: exp.paidBy }))}
          >
            Add expense
          </button>
          {error && <span className="text-[12px] font-medium text-terracotta">{error}</span>}
        </div>
      </Box>

      {(book.salaries ?? []).map((s) => {
        const n = salaryMonths(s, today());
        return (
          <Box key={s.person} title={`${s.person}'s salary (note only)`} desc="Written down for reference. Not deducted: it isn't in the expenses, the owed amounts or the profit.">
            <p className="text-[13.5px] text-ink">
              <strong>{mx(s.monthly)} MXN a month</strong>, starting {monthLabel(s.from)}. So far: {n} month{n === 1 ? "" : "s"}, {mx(n * s.monthly)} MXN, including this month.
            </p>
          </Box>
        );
      })}

      <Box title={`Expenses ${year}`} desc="By month, newest first. Click a month to open or close it.">
        {list.length === 0 ? (
          <p className="text-[13px] italic text-sage">No expenses recorded for {year}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr>{["Date", "Expense", "Description", "Paid by", "Amount", "USD", ...OWED_PEOPLE.map((p) => `Owed to ${p}`), "Receipt", ""].map((h, i) => <th key={i} className={`${th} ${/^(Amount|USD|Owed)/.test(h) ? "text-right" : ""}`}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {months.map((m) => {
                  const inMonth = list.filter((e) => e.date.startsWith(m));
                  const sum = inMonth.reduce((s, e) => s + e.amount, 0);
                  return (
                    <Fragment key={m}>
                <tr className="bg-cream/60 font-semibold">
                  <td className={td} colSpan={4}>
                    <button className="font-semibold text-forest" aria-expanded={isOpen(m)} onClick={() => setToggled({ ...toggled, [m]: !isOpen(m) })}>
                      {isOpen(m) ? "▾" : "▸"} {monthLabel(m)} <span className="font-normal text-sage">({inMonth.length})</span>
                    </button>
                  </td>
                  <td className={tdr}>{mx(sum)}</td>
                  <td className={tdr}>{expUsd(inMonth, rate)}</td>
                  {OWED_PEOPLE.map((p) => <td key={p} className={tdr}>{owedTo(inMonth, p) ? mx(owedTo(inMonth, p)) : "—"}</td>)}
                  <td className={td} colSpan={2} />
                </tr>
                {isOpen(m) && inMonth.map((e) => (
                  <tr key={e.id}>
                    <td className={td}>{e.date}</td>
                    <td className={`${td} font-medium`}>{e.name}</td>
                    <td className={`${td} text-sage`}>{e.description}</td>
                    <td className={td}>
                      <select
                        aria-label={`Who paid ${e.name} on ${e.date}`}
                        className="rounded-lg border border-sand bg-white px-2 py-1 text-[12.5px] text-ink outline-none focus:border-forest"
                        value={e.paidBy ?? ""}
                        disabled={busy}
                        onChange={(ev) => run(() => bookUpdate("expenses", e.id, { paidBy: ev.target.value }))}
                      >
                        {!e.paidBy && <option value="">Choose…</option>}
                        {PAYERS.map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </td>
                    <td className={tdr}>{mx(e.amount)}</td>
                    <td className={`${tdr} text-sage`}>{expUsd([e], rate)}</td>
                    {OWED_PEOPLE.map((p) => <td key={p} className={tdr}>{e.paidBy === p ? mx(e.amount) : "—"}</td>)}
                    <td className={td}>
                      {e.receipt ? (
                        <ReceiptLink path={e.receipt} urls={receiptUrls} />
                      ) : (
                        <ReceiptPicker label="Attach receipt" onUploaded={(path) => run(() => bookUpdate("expenses", e.id, { receipt: path }))} />
                      )}
                    </td>
                    <td className={td}>
                      <button className="text-[12px] text-sage hover:text-terracotta" disabled={busy} onClick={() => confirm("Delete this expense?") && run(() => bookDelete("expenses", e.id))}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                    </Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-cream/60 font-semibold">
                  <td className={td} colSpan={4}>Total {year}</td>
                  <td className={tdr}>{mx(total)}</td>
                  <td className={tdr}>{expUsd(list, rate)}</td>
                  {OWED_PEOPLE.map((p) => <td key={p} className={tdr}>{mx(owedTo(list, p))}</td>)}
                  <td className={td} colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Box>
    </>
  );
}

