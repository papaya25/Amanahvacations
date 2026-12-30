"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createFromOrder } from "../invoices/actions";
import { PageHead } from "../AdminUI";
import { createManualOrder, lookupStripePayment, updateOrder, updateOrderStatus, type PackageTransfer } from "./actions";
import { ORDER_STATUSES, type AdminOrder } from "./types";
import { readInvoice, type InvoiceFill } from "./readInvoice";
import { PAYMENT_METHODS, SOURCES, estimateFee, parseStripeRef, type CostPart } from "@/lib/accounting";

const fmtMXN = (n: number) => `$${n.toLocaleString("en-US")} MXN`;
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const STATUS_STYLES: Record<string, string> = {
  "Pending payment": "bg-sand text-sage",
  "Pending confirmation": "bg-gold/15 text-[#8a6a1e]",
  Paid: "bg-forest/15 text-forest",
  "Paid (test mode)": "bg-forest/15 text-forest",
  Confirmed: "bg-forest/10 text-forest",
  Completed: "bg-forest/15 text-forest",
  Cancelled: "bg-terracotta/10 text-terracotta",
};

type CatalogOption = { id: string; name: string };
/** Customized-package suggestion: price / cost by group size (index 0 = 1 person … 9 = 10). */
export type ActivityPick = { name: string; price: (number | null)[]; cost: (number | null)[] };
type PartnerOption = { name: string; affiliate: boolean; provider: boolean };
type Catalogs = { tour: CatalogOption[]; package: CatalogOption[]; park: CatalogOption[]; activities: ActivityPick[]; invoices: CatalogOption[] };
type Kind = "tour" | "package" | "park" | "custom";
const KIND_LABEL: Record<Kind, string> = { tour: "tour", package: "package", park: "park", custom: "package" };
type Activity = { name: string; date: string; price: number; cost: number; performedBy: string; note: string };
const BLANK_ACTIVITY: Activity = { name: "", date: "", price: 0, cost: 0, performedBy: "", note: "" };
const BLANK_TRANSFER: PackageTransfer = { kind: "pickup", date: "", flight: "", time: "", place: "", provider: "", price: 0, cost: 0, collects: 0 };
// "Card" = the provider's own card terminal (the 5% goes to their processor);
// cards WE charge always go through Stripe or PayPal.
const METHOD_LABEL: Record<string, string> = { Card: "Card (provider's terminal)" };

/** Paid in dollars → our exchange rate, theirs, and fees to bring it to Mexico. */
const USD_METHODS = ["Stripe", "PayPal", "Wise", "Bank transfer"];
const FEE_LABEL: Record<string, string> = { PayPal: "PayPal fee", Wise: "Wise fee", "Bank transfer": "Bank / conversion fee" };

/** Type badge for the list: what the booking mainly is. */
function orderType(o: AdminOrder): string {
  const it = o.items ?? [];
  if (o.source === "tutcasa") return "Tour · TutCasa";
  if (it.some((i) => i.kind === "package" || (i.meta?.pkgId && i.meta.pkgId !== "tour"))) return "Package";
  if (it.some((i) => i.kind === "tour" || i.meta?.tour_key)) return "Tour";
  if (it.some((i) => i.meta?.activity_id)) return "Park";
  if (it.some((i) => i.kind === "stay")) return "Stay";
  return "Activity";
}

type Fields = {
  kind: Kind; catalogId: string; title: string; customerName: string; customerPhone: string; customerEmail: string;
  people: number; date: string; totalMXN: number; paymentMethod: string; cardSurcharge: boolean; stripeFee: number; stripeRef: string;
  source: string; extraActivity: string; extraActivityPrice: number; customization: string; costMXN: number;
  performedBy: string; notes: string; parts: CostPart[]; activities: Activity[]; transfers: PackageTransfer[];
  fxRate: number; // MXN per USD we used to quote the client (e.g. 17.5)
  fxGain: number; // pesos it really became minus our quote (price + 5%): their exchange rate vs ours
  bankFee: number; // fee to move the money to our Mexican bank
  paidAmount: number; // Wise / bank / PayPal: what the client paid…
  paidCurrency: "MXN" | "USD"; // …in this currency
  paidRate: number; // USD: the rate Wise / the bank / PayPal applied
};

const BLANK: Fields = {
  kind: "tour", catalogId: "", title: "", customerName: "", customerPhone: "", customerEmail: "", people: 2, date: "",
  totalMXN: 0, paymentMethod: "Cash", cardSurcharge: true, stripeFee: 0, stripeRef: "", source: "WhatsApp / direct",
  extraActivity: "", extraActivityPrice: 0, customization: "", costMXN: 0, performedBy: "", notes: "", parts: [], activities: [], transfers: [], fxRate: 0, fxGain: 0, bankFee: 0,
  paidAmount: 0, paidCurrency: "USD", paidRate: 0,
};

/** "2026-10-29" or "August 26, 2026" → YYYY-MM-DD for the date input. */
function isoDate(raw?: string): string {
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const t = new Date(raw);
  return Number.isNaN(+t) ? "" : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

/** The day of the tour / park / check-in (earliest item date), not the day it was booked. */
function tripDate(o: AdminOrder): string {
  return (o.items ?? []).map((i) => isoDate(i.meta?.date || i.meta?.checkin)).filter(Boolean).sort()[0] ?? "";
}
const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const fmtMonth = (ym: string) => new Date(`${ym}-15T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });

/** Prefill the form from an existing order. */
function fieldsFromOrder(o: AdminOrder, partners: PartnerOption[]): Fields {
  const items = o.items ?? [];
  const fee = items.find((i) => i.title.startsWith("Card payment fee"));
  const extra = items.find((i) => i.id === "m2");
  const fx = items.find((i) => i.meta?.fx);
  const main = items.find((i) => i !== fee && i !== extra && i !== fx) ?? items[0];
  const m = (main?.meta ?? {}) as Record<string, string>;
  const kind: Kind = m.pkgId === "custom" ? "custom" : m.pkgId && m.pkgId !== "tour" ? "package" : m.activity_id ? "park" : "tour";
  const transfers: PackageTransfer[] = kind === "custom" ? items.filter((i) => i.meta?.transfer).map((i) => JSON.parse(i.meta!.transfer)) : [];
  const activities: Activity[] =
    kind === "custom"
      ? items.filter((i) => i !== fee && i !== fx && !i.meta?.transfer).map((i) => ({
          name: i.title, date: isoDate(i.meta?.date), price: i.total, cost: Number(i.meta?.manual_cost) || 0,
          performedBy: i.meta?.performed_by ?? "", note: i.meta?.note ?? "",
        }))
      : [];
  const referrerName = partners.find((p) => p.name.toLowerCase() === (o.referrer ?? "").toLowerCase())?.name ?? (o.referrer === "tutcasa" ? "TutCasa" : "");
  return {
    kind,
    catalogId: m.tour_key || m.pkgId || m.activity_id || "",
    title: kind === "custom" ? m.custom_pkg ?? "" : main?.title ?? "",
    customerName: o.customer_name,
    customerPhone: o.customer_whatsapp ?? "",
    customerEmail: o.customer_email ?? "",
    people: main?.people || 1,
    date: isoDate(m.date || m.checkin),
    totalMXN: o.total - (fee?.total ?? 0) - (fx?.total ?? 0),
    paymentMethod: o.payment_method,
    cardSurcharge: Boolean(fee),
    stripeFee: Number(o.acct?.fee) || 0,
    stripeRef: o.acct?.stripeRef ?? "",
    source: o.acct?.source ?? (referrerName || (o.source === "manual" ? "WhatsApp / direct" : "Website")),
    extraActivity: extra?.title ?? "",
    extraActivityPrice: extra?.total ?? 0,
    customization: m.custom ?? "",
    costMXN: Number(m.manual_cost ?? o.acct?.cost) || 0,
    performedBy: m.performed_by ?? o.acct?.provider ?? "",
    notes: o.notes ?? "",
    parts: kind === "custom" ? [] : o.acct?.parts ?? [],
    activities,
    transfers,
    fxRate: Number((o.acct as { fxRate?: number } | null)?.fxRate) || 0,
    fxGain: fx?.total ?? 0,
    bankFee: Number((o.acct as { bankFee?: number } | null)?.bankFee) || 0,
    paidAmount: Number((o.acct as { paidAmount?: number } | null)?.paidAmount) || 0,
    paidCurrency: (o.acct as { paidCurrency?: string } | null)?.paidCurrency === "MXN" ? "MXN" : "USD",
    paidRate: Number((o.acct as { paidRate?: number } | null)?.paidRate) || 0,
  };
}

/** Invoice read by the AI → a customized package: its activities (our cost filled
    when the name is one of ours), transfers, client, and our exchange rate (MXN ÷ USD). */
function applyFill(p: Fields, fill: InvoiceFill, catalog: ActivityPick[]): Fields {
  const people = Math.max(1, Math.round(fill.people) || p.people || 1);
  const n = Math.min(people, 10) - 1;
  const activities: Activity[] = fill.activities.map((a) => ({
    ...BLANK_ACTIVITY, name: a.name, date: a.date, price: Math.round(a.price) || 0,
    cost: catalog.find((c) => c.name.toLowerCase() === a.name.toLowerCase())?.cost[n] ?? 0,
  }));
  const transfers: PackageTransfer[] = fill.transfers.map((t) => ({ ...BLANK_TRANSFER, ...t, price: Math.round(t.price) || 0 }));
  // Invoice shows only a total: it goes on the first line (split it between the lines if you want).
  // A dollars-only invoice is converted at our exchange rate.
  const lines = [...activities, ...transfers];
  const totalMXN = fill.totalMXN > 0 ? fill.totalMXN : fill.subtotalUSD > 0 && p.fxRate > 0 ? fill.subtotalUSD * p.fxRate : 0;
  if (lines.length && !lines.some((l) => l.price) && totalMXN > 0) lines[0].price = Math.round(totalMXN);
  const price = lines.reduce((s, a) => s + a.price, 0);
  const quote = price + (fill.cardFeeIncluded ? Math.round(price * 0.05) : 0);
  return {
    ...p, kind: "custom", catalogId: "", title: fill.packageName || p.title,
    customerName: fill.customerName || p.customerName, customerPhone: fill.customerPhone || p.customerPhone,
    customerEmail: fill.customerEmail || p.customerEmail, people, cardSurcharge: fill.cardFeeIncluded,
    paymentMethod: fill.cardFeeIncluded && fill.totalUSD > 0 ? "Stripe" : p.paymentMethod,
    activities: activities.length ? activities : [{ ...BLANK_ACTIVITY }], transfers,
    fxRate: !p.fxRate && fill.totalUSD > 0 && quote > 0 ? Math.round((quote / fill.totalUSD) * 100) / 100 : p.fxRate,
    notes: [p.notes, fill.notes].filter(Boolean).join(" · "),
  };
}

function FillFromInvoice({ catalogs, rate, setRate, onFill }: { catalogs: Catalogs; rate: number; setRate: (n: number) => void; onFill: (fill: InvoiceFill) => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const run = async (input: Parameters<typeof readInvoice>[0]) => {
    setBusy(true);
    setMsg("");
    const res = await readInvoice({ ...input, catalog: catalogs.activities.map((c) => c.name) });
    setBusy(false);
    if (!res.ok) return setMsg(res.error);
    onFill(res.fill);
    const f = res.fill;
    setMsg(
      !f.totalMXN && f.subtotalUSD && !rate
        ? `Filled — the invoice is in dollars (${f.subtotalUSD} USD before the card fee): type your exchange rate and read it again to get the pesos.`
        : "✓ Filled from the invoice — check the prices, then add our costs and drivers.",
    );
  };
  const pickFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 7 * 1024 * 1024) return setMsg("That file is too big (7 MB max).");
    const r = new FileReader();
    r.onload = () => run({ file: String(r.result).split(",")[1], mediaType: file.type });
    r.readAsDataURL(file);
  };
  return (
    <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-gold/40 bg-gold/5 p-3">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[1.2px] text-[#8a6a1e]">Fill from an invoice</span>
      <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
        <label className="flex items-center gap-1.5 text-sage">
          Our exchange rate
          <input type="number" min={0} step="0.01" className="w-[80px] rounded-full border-[1.5px] border-sand bg-white px-3 py-1.5 text-ink" value={rate || ""} onChange={(e) => setRate(Number(e.target.value) || 0)} placeholder="17.5" />
        </label>
        <label className={`cursor-pointer rounded-full border-[1.5px] border-forest px-4 py-1.5 font-semibold text-forest hover:bg-forest hover:text-white ${busy ? "pointer-events-none opacity-50" : ""}`}>
          Upload PDF or photo
          <input type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {catalogs.invoices.length > 0 && (
          <select disabled={busy} className="rounded-full border-[1.5px] border-sand bg-white px-3 py-1.5 text-ink" value="" onChange={(e) => e.target.value && run({ docId: e.target.value })}>
            <option value="">…or one made on the website</option>
            {catalogs.invoices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
        {busy && <span className="text-sage">Reading the invoice… (10–20 seconds)</span>}
        {msg && <span className={msg.startsWith("✓") ? "text-forest" : "text-terracotta"}>{msg}</span>}
      </div>
      <p className="mt-1 text-[11px] text-sage">Type your exchange rate (for invoices in dollars), then upload. The AI fills the client, people, activities with dates and prices, and airport transfers. Then paste the Stripe ID and add our costs and drivers.</p>
    </div>
  );
}

/** One form for "add a booking" and "edit". `limited` = website order: its
    paid items and price are fixed; only customer and accounting info change. */
function OrderForm({
  initial, submitLabel, onSubmit, catalogs, partners, limited = false,
}: {
  initial: Fields;
  submitLabel: string;
  onSubmit: (f: Fields & { stripeFee: number }) => Promise<{ ok: boolean; error?: string }>;
  catalogs: Catalogs;
  partners: PartnerOption[];
  limited?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState(initial);
  const [stripeInfo, setStripeInfo] = useState<{ charged: number; fee: number; received: number } | { error: string } | null>(null);
  const custom = f.kind === "custom";
  const options: CatalogOption[] = f.kind === "custom" ? [] : catalogs[f.kind];
  // Customized package: the price is the sum of its activities.
  const price = custom ? [...f.activities, ...f.transfers].reduce((t, a) => t + (a.price || 0), 0) : f.totalMXN;
  const customCost = [...f.activities, ...f.transfers].reduce((t, a) => t + (a.cost || 0), 0);
  const setTr = (i: number, k: keyof PackageTransfer, v: string | number) =>
    setF((x) => ({ ...x, transfers: x.transfers.map((t, j) => (j === i ? { ...t, [k]: v } : t)) }));
  const isCard = f.paymentMethod === "Card" || f.paymentMethod === "Stripe";
  const surcharge = isCard && f.cardSurcharge ? Math.round(price * 0.05) : 0;
  const quote = price + surcharge; // what we asked the client, in pesos at our exchange rate
  const stripeOk = f.paymentMethod === "Stripe" && stripeInfo && !("error" in stripeInfo) ? stripeInfo : null;
  // Gain = what Stripe really charged in pesos − our quote (follows price edits); typed by hand without a Stripe ID.
  const usdPay = USD_METHODS.includes(f.paymentMethod);
  const fxPay = usdPay || f.paymentMethod === "Cash"; // cash can be dollars too (paid to the driver)
  // Wise / bank / PayPal: client paid X USD × the rate they applied = pesos; minus our quote = gain or loss.
  const paidMXN = f.paidCurrency === "USD" ? Math.round(f.paidAmount * f.paidRate) : f.paidAmount;
  const fxGain = !fxPay ? 0 : stripeOk ? stripeOk.charged - quote : f.paymentMethod === "Stripe" ? f.fxGain : f.paidCurrency === "USD" && paidMXN > 0 ? paidMXN - quote : 0;
  const feeEstimate = estimateFee("Stripe", price + surcharge);
  const setAct = (i: number, k: keyof Activity, v: string | number) =>
    setF((x) => ({ ...x, activities: x.activities.map((a, j) => (j === i ? { ...a, [k]: v } : a)) }));
  const set = (k: keyof Fields, v: string | number | boolean) => setF((p) => ({ ...p, [k]: v }));
  // Stripe ID pasted → ask Stripe and fill the price (before the 5% card fee) and Stripe's fee.
  const stripeId = f.paymentMethod === "Stripe" ? parseStripeRef(f.stripeRef) : "";
  useEffect(() => {
    if (!stripeId) return setStripeInfo(null);
    let live = true;
    lookupStripePayment(stripeId).then((r) => {
      if (!live) return;
      if (!r.ok) return setStripeInfo({ error: r.error });
      setStripeInfo(r);
      // Price fills only when empty: Maher's own quote (his exchange rate) wins over Stripe's conversion.
      setF((p) => ({ ...p, stripeFee: r.fee, ...(p.kind === "custom" || p.totalMXN > 0 ? {} : { totalMXN: Math.round(r.charged / (p.cardSurcharge ? 1.05 : 1)) }) }));
    });
    return () => { live = false; };
  }, [stripeId]);
  const inputCls = "w-full rounded-xl border-[1.5px] border-sand bg-white px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-forest";
  const labelCls = "mb-1 block text-[11px] font-semibold uppercase tracking-[1.2px] text-forest";
  const methods = [...new Set([f.paymentMethod, ...PAYMENT_METHODS].filter(Boolean))];
  const sources = [...new Set([f.source, ...SOURCES, ...partners.filter((p) => p.affiliate).map((p) => p.name)])];

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    const title = options.find((o) => o.id === f.catalogId)?.name ?? f.title;
    const dates = [...f.activities, ...f.transfers].map((a) => a.date).filter(Boolean).sort();
    const res = await onSubmit({
      ...f, title, fxGain, fxRate: fxPay ? f.fxRate : 0, bankFee: usdPay ? f.bankFee : 0,
      paidAmount: fxPay && f.paymentMethod !== "Stripe" ? f.paidAmount : 0,
      stripeFee: f.paymentMethod === "Stripe" ? f.stripeFee || (f.stripeRef ? 0 : feeEstimate) : usdPay ? f.stripeFee : 0,
      ...(custom ? { totalMXN: price, date: dates[0] ?? "" } : {}),
    });
    setBusy(false);
    if (!res.ok) setError(res.error ?? "Something went wrong.");
  };

  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {limited && (
        <div className="sm:col-span-2 lg:col-span-4 grid gap-x-6 gap-y-1 rounded-xl border border-sand bg-white p-3 text-[13px] text-ink sm:grid-cols-2 lg:grid-cols-3">
          <div><span className="text-sage">Booked: </span><strong>{f.title || "—"}</strong></div>
          <div><span className="text-sage">Date: </span>{f.date ? new Date(`${f.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "—"}</div>
          <div><span className="text-sage">People: </span>{f.people}</div>
          <div><span className="text-sage">Paid: </span>${f.totalMXN.toLocaleString("en-US")} MXN · {f.paymentMethod || "—"}</div>
          {f.stripeFee > 0 && <div><span className="text-sage">Stripe kept: </span>${f.stripeFee.toLocaleString("en-US")} → you received <strong>${(f.totalMXN - f.stripeFee).toLocaleString("en-US")}</strong></div>}
          {f.stripeRef && <div className="truncate"><span className="text-sage">Stripe ID: </span><span className="font-mono text-[12px]">{f.stripeRef}</span></div>}
        </div>
      )}
      {!limited && <FillFromInvoice catalogs={catalogs} rate={f.fxRate} setRate={(n) => set("fxRate", n)} onFill={(fill) => setF((p) => applyFill(p, fill, catalogs.activities))} />}
      {!limited && (
        <>
          <div>
            <span className={labelCls}>Type</span>
            <select
              className={inputCls}
              value={f.kind}
              onChange={(e) => {
                const kind = e.target.value as Kind;
                setF((p) => ({ ...p, kind, catalogId: "", activities: kind === "custom" && !p.activities.length ? [{ ...BLANK_ACTIVITY }] : p.activities }));
              }}
            >
              <option value="tour">Tour</option>
              <option value="package">Package</option>
              <option value="park">Park</option>
              <option value="custom">Customized package</option>
            </select>
          </div>
          {custom ? (
            <div><span className={labelCls}>Package name</span><input className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Customized package" /></div>
          ) : (
          <div>
            <span className={labelCls}>Which {KIND_LABEL[f.kind]}</span>
            <select className={inputCls} value={f.catalogId} onChange={(e) => set("catalogId", e.target.value)}>
              <option value="">{f.title && !f.catalogId ? f.title : "Choose…"}</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
          )}
        </>
      )}
      <div><span className={labelCls}>Customer name *</span><input className={inputCls} value={f.customerName} onChange={(e) => set("customerName", e.target.value)} /></div>
      <div><span className={labelCls}>Customer phone</span><input className={inputCls} value={f.customerPhone} onChange={(e) => set("customerPhone", e.target.value)} placeholder="+1 ..." /></div>
      <div><span className={labelCls}>Customer email</span><input type="email" className={inputCls} value={f.customerEmail} onChange={(e) => set("customerEmail", e.target.value)} /></div>
      {!limited && (
        <>
          {!custom && <div><span className={labelCls}>{f.kind === "package" ? "Check-in *" : `${f.kind === "park" ? "Park" : "Tour"} date *`}</span><input type="date" className={inputCls} value={f.date} onChange={(e) => set("date", e.target.value)} /></div>}
          <div><span className={labelCls}>People</span><input type="number" min={1} className={inputCls} value={f.people === 0 ? "" : f.people} onChange={(e) => set("people", Number(e.target.value) || 1)} /></div>
          <div>
            <span className={labelCls}>Price (before card fee)</span>
            {custom ? (
              <div className="rounded-xl border-[1.5px] border-sand bg-cream px-3.5 py-2.5 text-[13px] font-semibold text-ink">
                ${price.toLocaleString("en-US")} <span className="font-normal text-sage">· sum of the activities</span>
              </div>
            ) : (
              <input type="number" min={0} className={inputCls} value={f.totalMXN === 0 ? "" : f.totalMXN} onChange={(e) => set("totalMXN", Number(e.target.value) || 0)} placeholder="MXN" />
            )}
          </div>
          {custom && (
            <div>
              <span className={labelCls}>Our total cost</span>
              <div className="rounded-xl border-[1.5px] border-sand bg-cream px-3.5 py-2.5 text-[13px] font-semibold text-ink">
                ${customCost.toLocaleString("en-US")} <span className="font-normal text-sage">· sum of the costs</span>
              </div>
            </div>
          )}
          <div>
            <span className={labelCls}>Payment method</span>
            <select className={inputCls} value={f.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)}>
              {methods.map((m) => (<option key={m} value={m}>{METHOD_LABEL[m] ?? m}</option>))}
            </select>
          </div>
          {isCard && (
            <div>
              <label className={labelCls + " flex items-center gap-1.5"}>
                <input type="checkbox" className="h-3.5 w-3.5 accent-forest" checked={f.cardSurcharge} onChange={(e) => set("cardSurcharge", e.target.checked)} />
                Client pays +5% card fee
              </label>
              <div className="rounded-xl border-[1.5px] border-sand bg-cream px-3.5 py-2.5 text-[13px] text-ink">
                {surcharge ? <>+${surcharge.toLocaleString("en-US")} → client pays <strong>${quote.toLocaleString("en-US")}</strong></> : "No surcharge"}
              </div>
              {f.paymentMethod === "Card" && surcharge > 0 && <p className="mt-1 text-[11px] text-sage">The 5% goes to the provider&apos;s card processor, not to you.</p>}
            </div>
          )}
          {fxPay && (() => {
            const mx = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
            const usd = f.fxRate > 0 ? quote / f.fxRate : 0;
            if (f.paymentMethod !== "Stripe") {
              // Wise / bank transfer / PayPal / cash: what the client paid, in MXN or USD (+ the rate applied).
              const usdPaid = f.paidCurrency === "USD";
              return (
                <>
                  <div>
                    <span className={labelCls}>Exchange rate we used</span>
                    <input type="number" min={0} step="0.01" className={inputCls} value={f.fxRate || ""} onChange={(e) => set("fxRate", Number(e.target.value) || 0)} placeholder="MXN per 1 USD, e.g. 17.5" />
                    {usd > 0 && <p className="mt-1 text-[11px] text-sage">{mx(quote)} MXN ÷ {f.fxRate} = <strong className="text-ink">{Math.round(usd).toLocaleString("en-US")} USD</strong> asked from the client</p>}
                  </div>
                  <div>
                    <span className={labelCls}>Client paid</span>
                    <div className="flex gap-2">
                      <input type="number" min={0} step="0.01" className={`${inputCls} min-w-0 flex-1`} value={f.paidAmount || ""} onChange={(e) => set("paidAmount", Number(e.target.value) || 0)} placeholder={usdPaid ? "e.g. 1837" : "e.g. 32150"} />
                      <select aria-label="Currency the client paid in" className={`${inputCls} !w-[92px] shrink-0`} value={f.paidCurrency} onChange={(e) => set("paidCurrency", e.target.value as "MXN" | "USD")}>
                        <option value="USD">USD</option>
                        <option value="MXN">MXN</option>
                      </select>
                    </div>
                    {!usdPaid && f.paidAmount > 0 && f.paidAmount !== quote && <p className="mt-1 text-[11px] text-sage">Your quote is {mx(quote)} — paid in pesos, so no exchange-rate gain.</p>}
                  </div>
                  {usdPaid && (
                    <div>
                      <span className={labelCls}>{f.paymentMethod === "Cash" ? "Rate the dollars were counted at" : `Rate applied (${f.paymentMethod})`}</span>
                      <input type="number" min={0} step="0.0001" className={inputCls} value={f.paidRate || ""} onChange={(e) => set("paidRate", Number(e.target.value) || 0)} placeholder="MXN per 1 USD they gave, e.g. 19.05" />
                      {paidMXN > 0 && (
                        <p className={`mt-1 text-[11px] leading-[1.5] ${fxGain < 0 ? "text-terracotta" : "text-forest"}`}>
                          {f.paidAmount.toLocaleString("en-US")} USD × {f.paidRate} = {mx(paidMXN)} − your quote {mx(quote)} = <strong>{fxGain < 0 ? "−" : "+"}{mx(Math.abs(fxGain))}</strong> exchange-rate {fxGain < 0 ? "loss" : "gain"}
                        </p>
                      )}
                    </div>
                  )}
                  {usdPay && (
                    <div>
                      <span className={labelCls}>{FEE_LABEL[f.paymentMethod] ?? "Fee"} (MXN)</span>
                      <input type="number" min={0} className={inputCls} value={f.stripeFee || ""} onChange={(e) => set("stripeFee", Number(e.target.value) || 0)} placeholder="What they kept" />
                    </div>
                  )}
                </>
              );
            }
            return (
              <>
                <div>
                  <span className={labelCls}>Exchange rate we used</span>
                  <input type="number" min={0} step="0.01" className={inputCls} value={f.fxRate || ""} onChange={(e) => set("fxRate", Number(e.target.value) || 0)} placeholder="MXN per 1 USD, e.g. 17.5" />
                  {usd > 0 && <p className="mt-1 text-[11px] text-sage">{mx(quote)} MXN ÷ {f.fxRate} = <strong className="text-ink">{Math.round(usd).toLocaleString("en-US")} USD</strong> asked from the client</p>}
                </div>
                <div>
                  <span className={labelCls}>Exchange-rate gain</span>
                  {stripeOk ? (
                    <div className={`rounded-xl border-[1.5px] border-sand bg-cream px-3.5 py-2.5 text-[13px] font-semibold ${fxGain < 0 ? "text-terracotta" : "text-forest"}`}>
                      {fxGain < 0 ? "−" : "+"}{mx(Math.abs(fxGain))} <span className="font-normal text-sage">· from Stripe</span>
                    </div>
                  ) : (
                    <input type="number" className={inputCls} value={f.fxGain || ""} onChange={(e) => set("fxGain", Number(e.target.value) || 0)} placeholder="Fills from the Stripe ID" />
                  )}
                  {stripeOk && (
                    <p className="mt-1 text-[11px] leading-[1.5] text-sage">
                      Stripe charged {mx(stripeOk.charged)} − your quote {mx(quote)} = {fxGain < 0 ? "−" : "+"}{mx(Math.abs(fxGain))}
                      {usd > 0 && <> · Stripe&apos;s rate ≈ {(stripeOk.charged / usd).toFixed(2)} vs your {f.fxRate}</>}
                    </p>
                  )}
                </div>
              </>
            );
          })()}
          {f.paymentMethod === "Stripe" && (
            <div>
              <span className={labelCls}>Stripe payment ID or link</span>
              <input className={inputCls} value={f.stripeRef} onChange={(e) => set("stripeRef", e.target.value.trim())} placeholder="pi_… or paste the Stripe link" />
              {!stripeInfo && <p className="mt-1 text-[11px] text-sage">Paste it and the price and Stripe&apos;s fee fill in by themselves.</p>}
              {stripeInfo && "error" in stripeInfo && <p className="mt-1 text-[11px] font-medium text-terracotta">{stripeInfo.error}</p>}
            </div>
          )}
          {f.paymentMethod === "Stripe" && stripeInfo && !("error" in stripeInfo) && (() => {
            const mx = (n: number) => `$${n.toLocaleString("en-US")}`;
            return (
              <div className="sm:col-span-2 rounded-xl border border-forest/30 bg-forest/5 px-3.5 py-2.5 text-[12.5px] leading-[1.7] text-ink">
                <div className="font-semibold text-forest">From Stripe</div>
                <div>Client paid <strong>{mx(stripeInfo.charged)}</strong></div>
                <div>Stripe kept <strong>{mx(stripeInfo.fee)}</strong> · you received <strong>{mx(stripeInfo.received)}</strong></div>
                <div className="mt-1 border-t border-forest/15 pt-1 text-sage">
                  Your prices {mx(price)}{surcharge > 0 && <> + card fee {mx(surcharge)}</>}{fxGain !== 0 && <> {fxGain > 0 ? "+" : "−"} exchange-rate {fxGain > 0 ? "gain" : "loss"} {mx(Math.abs(fxGain))}</>} = <strong className="text-ink">{mx(price + surcharge + fxGain)}</strong> ✓ what Stripe charged
                </div>
              </div>
            );
          })()}
          {f.paymentMethod === "Stripe" && !f.stripeRef && (
            <div>
              <span className={labelCls}>Stripe fee (what Stripe keeps)</span>
              <input type="number" min={0} className={inputCls} value={f.stripeFee === 0 ? "" : f.stripeFee} onChange={(e) => set("stripeFee", Number(e.target.value) || 0)} placeholder={`≈ ${feeEstimate} (estimate)`} />
            </div>
          )}
          {usdPay && (
            <div>
              <span className={labelCls}>Transfer fee to our bank (MXN)</span>
              <input type="number" min={0} className={inputCls} value={f.bankFee || ""} onChange={(e) => set("bankFee", Number(e.target.value) || 0)} placeholder="When moving it to the Mexican account" />
            </div>
          )}
        </>
      )}
      <div>
        <span className={labelCls}>Came from / affiliate</span>
        <select className={inputCls} value={f.source} onChange={(e) => set("source", e.target.value)}>
          {sources.map((s) => (<option key={s} value={s}>{partners.some((p) => p.affiliate && p.name === s) ? `${s} (affiliate — commission)` : s}</option>))}
        </select>
      </div>
      {!limited && custom && (
        <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-sand bg-cream/50 p-3">
          <span className={labelCls}>Activities in this package</span>
          <p className="mb-2 text-[12px] text-sage">One line per activity. Each one shows on the calendar on its own date, and its cost counts as owed to whoever performed it.</p>
          <div className="mb-1 hidden gap-2 text-[10.5px] font-semibold uppercase tracking-[1px] text-sage lg:grid lg:grid-cols-[minmax(0,1.4fr)_140px_110px_110px_150px_minmax(0,1fr)_60px]">
            <span>Activity</span><span>Date</span><span>Price</span><span>Our cost</span><span>Performed by</span><span>Note</span><span />
          </div>
          <datalist id="custom-activities">{catalogs.activities.map((c) => <option key={c.name} value={c.name} />)}</datalist>
          {f.activities.map((a, i) => (
            <div key={i} className="mb-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_140px_110px_110px_150px_minmax(0,1fr)_60px]">
              <input
                aria-label="Activity"
                list="custom-activities"
                className={inputCls}
                value={a.name}
                onChange={(e) => {
                  const name = e.target.value;
                  // Picked one of ours → fill its price and cost for this group size (still editable).
                  const pick = catalogs.activities.find((c) => c.name === name);
                  const n = Math.min(Math.max(f.people || 1, 1), 10) - 1;
                  setF((x) => ({ ...x, activities: x.activities.map((act, j) => (j !== i ? act : pick ? { ...act, name, price: pick.price[n] ?? act.price, cost: pick.cost[n] ?? act.cost } : { ...act, name })) }));
                }}
                placeholder="Type: akumal, xcaret… or anything"
              />
              <input aria-label="Date" type="date" className={inputCls} value={a.date} onChange={(e) => setAct(i, "date", e.target.value)} />
              <input aria-label="Price (MXN)" type="number" min={0} className={inputCls} value={a.price || ""} onChange={(e) => setAct(i, "price", Number(e.target.value) || 0)} placeholder="Price" />
              <input aria-label="Our cost (MXN)" type="number" min={0} className={inputCls} value={a.cost || ""} onChange={(e) => setAct(i, "cost", Number(e.target.value) || 0)} placeholder="Cost" />
              <input aria-label="Performed by" list="order-providers" className={inputCls} value={a.performedBy} onChange={(e) => setAct(i, "performedBy", e.target.value)} placeholder="Provider" />
              <input aria-label="Note" className={inputCls} value={a.note} onChange={(e) => setAct(i, "note", e.target.value)} placeholder="Note (optional)" />
              <button type="button" disabled={f.activities.length === 1 && !f.transfers.length} className="text-[12px] text-sage hover:text-terracotta disabled:opacity-30" onClick={() => setF((x) => ({ ...x, activities: x.activities.filter((_, j) => j !== i) }))}>Remove</button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3 text-[12px]">
            <button type="button" className="font-semibold text-forest hover:underline" onClick={() => setF((x) => ({ ...x, activities: [...x.activities, { ...BLANK_ACTIVITY }] }))}>+ Add an activity</button>
            <span className="text-sage">
              Price ${price.toLocaleString("en-US")} · our cost ${customCost.toLocaleString("en-US")}
              {surcharge > 0 && <> · client pays ${quote.toLocaleString("en-US")} with the 5% card fee</>}
            </span>
          </div>
          <div className="mt-4 border-t border-sand pt-3">
            <span className={labelCls}>Airport transfers in this package</span>
            <p className="mb-2 text-[12px] text-sage">Included in the package price. Each one also appears on the Airport transfers page (driver PDF, calendar, reminders) — Accounting counts it once, here in the package.</p>
            {f.transfers.map((t, i) => {
              const sm = "mb-0.5 block text-[10.5px] font-semibold uppercase tracking-[1px] text-sage";
              return (
                <div key={i} className="mb-2 grid gap-2 rounded-xl border border-sand bg-white p-2.5 sm:grid-cols-3 lg:grid-cols-5">
                  <label><span className={sm}>Type</span>
                    <select className={inputCls} value={t.kind} onChange={(e) => setTr(i, "kind", e.target.value)}>
                      <option value="pickup">🛬 Pickup</option>
                      <option value="dropoff">🛫 Drop-off</option>
                    </select>
                  </label>
                  <label><span className={sm}>Date</span><input type="date" className={inputCls} value={t.date} onChange={(e) => setTr(i, "date", e.target.value)} /></label>
                  <label><span className={sm}>Flight</span><input className={inputCls} value={t.flight} onChange={(e) => setTr(i, "flight", e.target.value)} placeholder="AA 1234" /></label>
                  <label><span className={sm}>{t.kind === "dropoff" ? "Pickup time at hotel" : "Landing time"}</span><input className={inputCls} value={t.time} onChange={(e) => setTr(i, "time", e.target.value)} placeholder={t.kind === "dropoff" ? "8:00 AM" : "5:15 PM"} /></label>
                  <label><span className={sm}>Hotel / address</span><input className={inputCls} value={t.place} onChange={(e) => setTr(i, "place", e.target.value)} /></label>
                  <label><span className={sm}>Driver</span><input list="order-providers" className={inputCls} value={t.provider} onChange={(e) => setTr(i, "provider", e.target.value)} /></label>
                  <label><span className={sm}>Price</span><input type="number" min={0} className={inputCls} value={t.price || ""} onChange={(e) => setTr(i, "price", Number(e.target.value) || 0)} placeholder="MXN" /></label>
                  <label><span className={sm}>Our cost</span><input type="number" min={0} className={inputCls} value={t.cost || ""} onChange={(e) => setTr(i, "cost", Number(e.target.value) || 0)} placeholder="MXN" /></label>
                  <label><span className={sm}>Driver collects</span><input type="number" min={0} className={inputCls} value={t.collects || ""} onChange={(e) => setTr(i, "collects", Number(e.target.value) || 0)} placeholder="Only if he collects" /></label>
                  <div className="flex items-end"><button type="button" className="h-[42px] text-[12px] text-sage hover:text-terracotta" onClick={() => setF((x) => ({ ...x, transfers: x.transfers.filter((_, j) => j !== i) }))}>Remove</button></div>
                </div>
              );
            })}
            <button type="button" className="text-[12px] font-semibold text-forest hover:underline" onClick={() => setF((x) => ({ ...x, transfers: [...x.transfers, { ...BLANK_TRANSFER, kind: x.transfers.some((t) => t.kind === "pickup") ? "dropoff" : "pickup" }] }))}>+ Add an airport transfer</button>
          </div>
        </div>
      )}
      {!limited && !custom && (
        <>
          <div className="sm:col-span-2"><span className={labelCls}>Extra activity added</span><input className={inputCls} value={f.extraActivity} onChange={(e) => set("extraActivity", e.target.value)} placeholder="e.g. Cenote Azul (optional)" /></div>
          <div><span className={labelCls}>Extra activity price</span><input type="number" min={0} className={inputCls} value={f.extraActivityPrice === 0 ? "" : f.extraActivityPrice} onChange={(e) => set("extraActivityPrice", Number(e.target.value) || 0)} placeholder="MXN — part of the price" /></div>
        </>
      )}
      {!custom && <div><span className={labelCls}>Our cost (whole booking)</span><input type="number" min={0} className={inputCls} value={f.costMXN === 0 ? "" : f.costMXN} onChange={(e) => set("costMXN", Number(e.target.value) || 0)} placeholder="MXN — for Profits" /></div>}
      {!limited && !custom && (
        <div className="sm:col-span-2"><span className={labelCls}>Customized activity (under this {KIND_LABEL[f.kind]})</span><input className={inputCls} value={f.customization} onChange={(e) => set("customization", e.target.value)} placeholder="e.g. Skip Valladolid, add private lunch (optional)" /></div>
      )}
      {custom && <datalist id="order-providers">{partners.filter((p) => p.provider).map((p) => <option key={p.name} value={p.name} />)}</datalist>}
      {!custom && <>
      <div>
        <span className={labelCls}>Performed by</span>
        <input list="order-providers" className={inputCls} value={f.performedBy} onChange={(e) => set("performedBy", e.target.value)} placeholder="Guide / provider" />
        <datalist id="order-providers">{partners.filter((p) => p.provider).map((p) => <option key={p.name} value={p.name} />)}</datalist>
      </div>
      <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-sand bg-cream/50 p-3">
        <span className={labelCls}>Split between suppliers (packages)</span>
        <p className="mb-2 text-[12px] text-sage">
          When several suppliers did parts of it, list each partner&apos;s part here. Only that part counts as owed to them; the rest of the cost is what you paid directly. You can also list what you paid yourself with “Amanah” as the partner (tickets, driver expenses…) — it is only shown, never owed. Leave empty when one provider did everything.
        </p>
        {f.parts.map((p, i) => {
          const setPart = (k: keyof CostPart, v: string | number) => setF((x) => ({ ...x, parts: x.parts.map((q, j) => (j === i ? { ...q, [k]: v } : q)) }));
          return (
            <div key={i} className="mb-2 grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)_140px_auto]">
              <input list="order-providers" aria-label="Partner" className={inputCls} value={p.partner} onChange={(e) => setPart("partner", e.target.value)} placeholder="Partner (JF…)" />
              <input aria-label="What they did" className={inputCls} value={p.what} onChange={(e) => setPart("what", e.target.value)} placeholder="What — e.g. Akumal + Tulum" />
              <input aria-label="Their part (MXN)" type="number" min={0} className={inputCls} value={p.cost || ""} onChange={(e) => setPart("cost", Number(e.target.value) || 0)} placeholder="MXN" />
              <button type="button" className="px-2 text-[12px] text-sage hover:text-terracotta" onClick={() => setF((x) => ({ ...x, parts: x.parts.filter((_, j) => j !== i) }))}>Remove</button>
            </div>
          );
        })}
        <div className="flex flex-wrap items-center gap-3 text-[12px]">
          <button type="button" className="font-semibold text-forest hover:underline" onClick={() => setF((x) => ({ ...x, parts: [...x.parts, { partner: "", what: "", cost: 0 }] }))}>+ Add a partner&apos;s part</button>
          {f.parts.length > 0 && (
            <span className="text-sage">
              Partners: ${f.parts.filter((p) => !/^amanah/i.test(p.partner.trim())).reduce((s, p) => s + (p.cost || 0), 0).toLocaleString("en-US")} · paid by you directly: ${Math.max(0, f.costMXN - f.parts.filter((p) => !/^amanah/i.test(p.partner.trim())).reduce((s, p) => s + (p.cost || 0), 0)).toLocaleString("en-US")}
            </span>
          )}
        </div>
      </div>
      </>}
      <div className="sm:col-span-2"><span className={labelCls}>Notes</span><input className={inputCls} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></div>
      <div className="flex items-end">
        <button
          onClick={submit}
          disabled={
            busy || !f.customerName.trim() ||
            (!limited && (custom
              ? !(price > 0) || f.activities.some((a) => (a.name || a.price || a.cost) && (!a.name.trim() || !a.date)) || f.transfers.some((t) => !t.date)
              : (!f.catalogId && !f.title) || !f.date || !(f.totalMXN > 0)))
          }
          className="h-[42px] w-full rounded-full bg-forest px-5 text-[13px] font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
      {limited && <p className="text-[12px] text-sage lg:col-span-4">Website booking: what was booked and paid can&apos;t change here — refund or re-book through the payment provider if needed.</p>}
      {error && <p className="text-[12.5px] font-medium text-terracotta lg:col-span-4">{error}</p>}
    </div>
  );
}

function ManualOrderForm({ catalogs, partners }: { catalogs: Catalogs; partners: PartnerOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-5 rounded-[18px] border border-sand bg-white p-5">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-full border-[1.5px] border-forest px-5 py-2 text-[13px] font-semibold text-forest transition hover:bg-forest hover:text-white"
      >
        {open ? "− Close" : "+ Add a booking manually (phone / WhatsApp sale)"}
      </button>
      {open && (
        <OrderForm
          initial={BLANK}
          submitLabel="Add booking"
          catalogs={catalogs}
          partners={partners}
          onSubmit={async (f) => {
            const res = await createManualOrder(f);
            if (res.ok) window.location.reload(); // simplest way to show the fresh list
            return res;
          }}
        />
      )}
    </div>
  );
}

export default function OrdersClient({ initial, openId, tourOptions, packageOptions, parkOptions, activityCatalog, invoiceOptions = [], partners }: { initial: AdminOrder[]; openId?: string; tourOptions: CatalogOption[]; packageOptions: CatalogOption[]; parkOptions: CatalogOption[]; activityCatalog: ActivityPick[]; invoiceOptions?: CatalogOption[]; partners: PartnerOption[] }) {
  const [orders, setOrders] = useState(initial);
  // Arriving from the calendar or an email (?open=ID): that booking opens and scrolls into view.
  const [open, setOpen] = useState<string | null>(openId ?? null);
  useEffect(() => {
    if (openId) document.getElementById(`order-${openId}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [openId]);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState("");
  const dated = orders.map((o) => ({ o, day: tripDate(o) || o.created_at.slice(0, 10) }));
  const months = [...new Set(dated.map((d) => d.day.slice(0, 7)))].sort().reverse();
  const q = query.trim().toLowerCase();
  const shown = dated
    .filter(({ o, day }) => (!month || day.startsWith(month)) && (!q || [o.id, o.customer_name, o.customer_email, o.customer_whatsapp, ...(o.items ?? []).map((i) => i.title)].some((v) => v?.toLowerCase().includes(q))))
    .sort((a, b) => b.day.localeCompare(a.day));
  const catalogs: Catalogs = { tour: tourOptions, package: packageOptions, park: parkOptions, activities: activityCatalog, invoices: invoiceOptions };

  const setStatus = async (id: string, status: string) => {
    setBusy(id);
    const prev = orders;
    setOrders(orders.map((o) => (o.id === id ? { ...o, status } : o)));
    const res = await updateOrderStatus(id, status);
    if (!res.ok) {
      setOrders(prev);
      alert(res.error ?? "Could not update the order status.");
    }
    setBusy(null);
  };

  return (
    <>
      <PageHead
        eyebrow="Overview"
        title="Orders & Bookings"
        desc="Every booking, newest first — website checkouts and manually added sales. Update the status as you confirm and complete each booking."
      />
      <ManualOrderForm catalogs={catalogs} partners={partners} />

      {orders.length === 0 ? (
        <div className="rounded-[20px] border border-sand bg-white px-6 py-14 text-center">
          <p className="font-serif text-[22px] font-semibold text-ink">No bookings yet</p>
          <p className="mx-auto mt-2 max-w-[400px] text-[13.5px] leading-[1.7] text-sage">
            When a customer places an order at checkout, it appears here instantly with their
            contact details and everything they booked.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              aria-label="Find a booking"
              placeholder="Find a booking: name, AMN number, email, phone or tour"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-[260px] flex-1 rounded-xl border-[1.5px] border-sand bg-white px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-forest"
            />
            <select
              aria-label="Month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border-[1.5px] border-sand bg-white px-3 py-2.5 text-[13px] text-ink outline-none focus:border-forest"
            >
              <option value="">All months</option>
              {months.map((m) => <option key={m} value={m}>{fmtMonth(m)}</option>)}
            </select>
          </div>
          {shown.length === 0 && <p className="px-1 text-[13px] text-sage">No booking matches.</p>}
          {shown.map(({ o, day }, i) => (
            <div key={o.id}>
            {(i === 0 || shown[i - 1].day.slice(0, 7) !== day.slice(0, 7)) && (
              <h3 className="px-1 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-[2px] text-terracotta">{fmtMonth(day.slice(0, 7))}</h3>
            )}
            <div id={`order-${o.id}`} className={`scroll-mt-20 rounded-[18px] border bg-white ${o.id === openId ? "border-forest ring-2 ring-forest/20" : "border-sand"}`}>
              <button
                onClick={() => setOpen(open === o.id ? null : o.id)}
                className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left"
              >
                <span className="font-mono text-[13px] font-semibold text-ink">{o.id}</span>
                <span className="text-[12.5px] font-medium text-ink">{fmtDay(day)}</span>
                <span className="text-[11.5px] text-sage">booked {fmtDate(o.created_at)}</span>
                <span className="text-[13px] font-medium text-ink">{o.customer_name}</span>
                <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[10.5px] font-bold text-forest">{orderType(o)}</span>
                {o.source === "manual" && <span className="rounded-full bg-sand px-2 py-0.5 text-[10.5px] font-bold text-sage">Manual</span>}
                {o.referrer && o.source !== "tutcasa" && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10.5px] font-bold text-[#8a6a1e]">via {o.referrer}</span>}
                <span className="hidden text-[12.5px] text-sage sm:inline">{o.customer_email}</span>
                <span className="ml-auto text-[13.5px] font-semibold text-ink">{fmtMXN(o.total)}</span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[o.status] ?? "bg-sand text-sage"}`}
                >
                  {o.status}
                </span>
                <span className="text-sage">{open === o.id ? "▴" : "▾"}</span>
              </button>

              {open === o.id && (
                <div className="border-t border-sand px-5 py-4">
                  <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
                    <div>
                      <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[2px] text-terracotta">
                        Booked items
                      </div>
                      <div className="space-y-2.5">
                        {o.items.filter((it) => !it.meta?.fx).map((it) => (
                          <div key={it.id} className="rounded-xl bg-cream/60 p-3">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="text-[13.5px] font-semibold text-ink">
                                {it.title}
                                {it.subtitle ? (
                                  <span className="font-normal text-sage"> — {it.subtitle}</span>
                                ) : null}
                              </span>
                              <span className="text-[13px] font-medium text-ink">
                                {it.total > 0 ? fmtMXN(it.total) : "On request"}
                              </span>
                            </div>
                            <ul className="mt-1 space-y-0.5 text-[12px] leading-[1.6] text-sage">
                              {it.details.map((d) => (
                                <li key={d}>· {d}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 space-y-1 text-[12.5px] text-sage">
                        <div>Subtotal: {fmtMXN(o.subtotal)}</div>
                        {o.discount > 0 && (
                          <div>
                            Discount: −{fmtMXN(o.discount)}
                            {o.promo_code ? ` (${o.promo_code}${o.discount_label ? ` — ${o.discount_label}` : ""})` : ""}
                          </div>
                        )}
                        {o.items.filter((it) => it.meta?.fx).map((it) => (
                          <div key={it.id}>{it.title}{(o.acct as { fxRate?: number } | null)?.fxRate ? ` (we quoted at ${(o.acct as { fxRate?: number }).fxRate})` : ""}: {it.total > 0 ? "+" : "−"}{fmtMXN(Math.abs(it.total))}</div>
                        ))}
                        <div className="font-semibold text-ink">Total: {fmtMXN(o.total)}</div>
                        <div>Payment method: {o.payment_method || "—"}</div>
                        <div>
                          Legal consent: {o.consent ? `✓ accepted${o.consent_at ? ` (${fmtDate(o.consent_at)})` : ""}` : "✗ missing"}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[2px] text-terracotta">
                        Customer
                      </div>
                      <div className="space-y-1 text-[13px] text-ink">
                        <div>{o.customer_name}</div>
                        <div>
                          <a className="text-forest underline underline-offset-2" href={`mailto:${o.customer_email}`}>
                            {o.customer_email}
                          </a>
                        </div>
                        {o.customer_whatsapp && (
                          <div>
                            <a
                              className="text-forest underline underline-offset-2"
                              href={`https://wa.me/${o.customer_whatsapp.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              WhatsApp: {o.customer_whatsapp}
                            </a>
                          </div>
                        )}
                        {o.notes && (
                          <div className="mt-2 rounded-xl bg-cream/60 p-3 text-[12.5px] leading-[1.6] text-sage">
                            <span className="font-semibold text-ink">Notes:</span> {o.notes}
                          </div>
                        )}
                      </div>

                      <div className="mt-4">
                        <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[2px] text-terracotta">
                          Status
                        </div>
                        <select
                          value={o.status}
                          disabled={busy === o.id}
                          onChange={(e) => setStatus(o.id, e.target.value)}
                          className="rounded-xl border-[1.5px] border-sand bg-white px-3 py-2 text-[13px] text-ink outline-none transition focus:border-forest disabled:opacity-60"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        onClick={() => setEditing(editing === o.id ? null : o.id)}
                        className="mt-4 rounded-full border-[1.5px] border-forest px-4 py-2 text-[12.5px] font-semibold text-forest transition hover:bg-forest hover:text-white"
                      >
                        {editing === o.id ? "Close edit" : "Edit booking"}
                      </button>
                      <MakeConfirmation orderId={o.id} />
                    </div>
                  </div>
                  {editing === o.id && (
                    <div className="mt-4 rounded-xl border border-sand bg-cream/40 p-4">
                      <OrderForm
                        initial={fieldsFromOrder(o, partners)}
                        submitLabel="Save changes"
                        catalogs={catalogs}
                        partners={partners}
                        limited={o.source !== "manual" && o.source !== "tutcasa"}
                        onSubmit={async (f) => {
                          const res = await updateOrder(o.id, f);
                          if (res.ok) window.location.reload();
                          return res;
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/** One click: a booking confirmation (AV folio) pre-filled from this order — or the existing one. */
function MakeConfirmation({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await createFromOrder(orderId);
          setBusy(false);
          if (res.ok && res.id) router.push(`/admin/invoices/${res.id}`);
          else setError(res.error ?? "Couldn't create it.");
        }}
        className="mt-2 block rounded-full border-[1.5px] border-gold px-4 py-2 text-[12.5px] font-semibold text-ink transition hover:bg-gold disabled:opacity-50"
      >
        {busy ? "Opening…" : "Make confirmation"}
      </button>
      {error && <p className="mt-1 text-[11.5px] text-terracotta">{error}</p>}
    </>
  );
}
