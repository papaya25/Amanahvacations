"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminRequest } from "@/lib/adminAuth.server";
import { ORDER_STATUSES, type AdminOrder } from "./types";
import { getPartners } from "@/lib/content/partners";
import { matchPartner, parseStripeRef, type CostPart } from "@/lib/accounting";
import { stripeConfigured, stripePaymentBT } from "@/lib/stripe";

export async function listOrders(): Promise<AdminOrder[] | null> {
  if (!(await isAdminRequest())) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("listOrders:", error.message);
    return null;
  }
  return data as AdminOrder[];
}

export async function updateOrderStatus(
  id: string,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminRequest())) return { ok: false, error: "Not logged in." };
  if (!(ORDER_STATUSES as readonly string[]).includes(status))
    return { ok: false, error: "Unknown status." };
  const supabase = createAdminClient();
  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/orders");
  return { ok: true };
}

/* ── Manual orders (phone/WhatsApp sales of a package, tour or park) ──────
   Inserted as normal orders with source='manual' so they flow into the
   dashboard splits, calendar, Profits and Accounting (meta carries
   pkgId/tour_key/activity_id for cost matching). No emails are sent — the
   sale already happened offline. The same builder powers "Edit". */

const CARD_FEE_PCT = 5;
/** Paid in dollars: exchange rate, its gain/loss and fees apply. */
const USD_METHODS = ["Stripe", "PayPal", "Wise", "Bank transfer"];

/** One activity inside a customized package (its own date, price, cost, provider). */
export type CustomActivity = { name: string; date: string; price: number; cost: number; performedBy: string; note: string };
/** An airport transfer inside a customized package: priced in the package, and
    mirrored to the Airport transfers page (driver PDF, calendar, reminders). */
export type PackageTransfer = {
  id?: string; // its transfer job, once saved
  kind: "pickup" | "dropoff"; date: string; flight: string; time: string; place: string;
  provider: string; price: number; cost: number; collects: number;
};

export type OrderInput = {
  kind: "package" | "tour" | "park" | "custom";
  activities?: CustomActivity[]; // kind "custom": the package's activities
  transfers?: PackageTransfer[]; // kind "custom": airport transfers included in the price
  catalogId: string; // package id, tour key or park id
  title: string; // display name from the picker (server stores what admin saw)
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  people: number;
  date: string; // YYYY-MM-DD (tour date / package check-in)
  totalMXN: number; // the agreed price, before any card fee
  paymentMethod?: string;
  cardSurcharge?: boolean; // Card / Stripe: add 5% on top for the client
  stripeFee?: number; // what Stripe kept (Accounting)
  stripeRef?: string; // Stripe payment id or link → exact fee + MXN received
  fxRate?: number; // Stripe: MXN per USD we used to quote the client
  fxGain?: number; // paid in USD: pesos it became minus our quote (price + 5%) — its own line
  bankFee?: number; // paid in USD: fee to move the money to our Mexican bank
  paidAmount?: number; // Wise / bank / PayPal: what the client paid…
  paidCurrency?: "MXN" | "USD"; // …in this currency
  paidRate?: number; // USD: the rate they applied
  source?: string; // where the client came from — an affiliate name earns commission
  extraActivity?: string; // another activity added to the tour
  extraActivityPrice?: number; // MXN, part of the total charged
  customization?: string; // customized activity / changes under this tour
  costMXN?: number; // what the whole booking costs US — drives Profits
  performedBy?: string; // guide / provider who ran it
  parts?: CostPart[]; // package: each partner's part of the cost
  notes?: string;
};

const cleanParts = (parts: CostPart[] | undefined) =>
  (parts ?? [])
    .map((p) => ({ partner: p.partner.trim(), what: p.what.trim(), cost: Math.round(Number(p.cost) || 0) }))
    .filter((p) => p.partner && p.cost > 0);

type Built = { items: Record<string, unknown>[]; total: number; referrer: string | null; acct: Record<string, unknown> };

async function buildManualOrder(input: OrderInput, keepMeta: Record<string, string> = {}): Promise<{ error: string } | Built> {
  if (input.kind === "custom") return buildCustomPackage(input, keepMeta);
  if (!input.customerName?.trim() || !input.date || !input.title?.trim()) {
    return { error: "Customer name, item and date are required." };
  }
  if (!(input.totalMXN > 0)) return { error: "Enter the total price (MXN)." };
  const people = Math.max(1, input.people || 1);
  const extraName = input.extraActivity?.trim() || "";
  const extraPrice = extraName ? Math.max(0, Math.round(input.extraActivityPrice || 0)) : 0;
  const total = Math.round(input.totalMXN);
  if (extraPrice > total) return { error: "The extra activity price can't exceed the total." };
  const custom = input.customization?.trim() || "";
  const performer = input.performedBy?.trim() || "";
  const cost = input.costMXN && input.costMXN > 0 ? Math.round(input.costMXN) : null;

  const details = [input.date, `${people} ${people === 1 ? "person" : "people"}`];
  if (custom) details.push(`Customized: ${custom}`);
  if (performer) details.push(`Performed by: ${performer}`);
  if (cost !== null) details.push(`Our cost: $${cost.toLocaleString("en-US")} MXN`);

  // The whole booking's cost sits on the main line (meta.manual_cost), so
  // Profits uses it instead of the catalogue cost table; the extra line
  // carries 0 so it isn't flagged as "cost missing".
  const baseMeta = {
    ...keepMeta,
    currency: "MXN",
    ...(input.kind === "tour"
      ? { tour_key: input.catalogId, date: input.date }
      : input.kind === "park"
        ? { activity_id: input.catalogId, date: input.date }
        : { pkgId: input.catalogId, checkin: input.date }),
    ...(custom ? { custom } : {}),
    ...(performer ? { performed_by: performer } : {}),
    ...(cost !== null ? { manual_cost: String(cost) } : {}),
  };
  const items: Record<string, unknown>[] = [
    {
      id: "m1",
      kind: input.kind === "park" ? "activity" : input.kind,
      title: input.title.trim(),
      subtitle: "Added manually",
      details,
      total: total - extraPrice,
      people,
      meta: baseMeta,
    },
  ];
  if (extraName) {
    items.push({
      id: "m2",
      kind: "activity",
      title: extraName,
      subtitle: `Extra with ${input.title.trim()}`,
      details: [input.date, `${people} ${people === 1 ? "person" : "people"}`],
      total: extraPrice,
      people,
      meta: { date: input.date, currency: "MXN", ...(cost !== null ? { manual_cost: "0" } : {}) },
    });
  }

  return finishOrder(input, items, total, people, input.date, cleanParts(input.parts));
}

/** Card fee line + accounting info, shared by every manual booking. */
async function finishOrder(
  input: OrderInput, items: Record<string, unknown>[], total: number, people: number, date: string, parts: CostPart[]
): Promise<Built> {
  /* Card fee: 5% on top, paid by the client.
     - "Card" = the provider's own terminal → the 5% goes to the provider's
       card processor, not to us (its cost equals the fee, so it nets to zero).
     - "Stripe" = our account → the 5% is ours; Stripe's own fee is a cost. */
  const isCard = input.paymentMethod === "Card" || input.paymentMethod === "Stripe";
  const cardFee = isCard && input.cardSurcharge !== false ? Math.round((total * CARD_FEE_PCT) / 100) : 0;
  if (cardFee > 0) {
    const viaProvider = input.paymentMethod === "Card";
    items.push({
      id: "m3",
      kind: "activity",
      title: `Card payment fee (${CARD_FEE_PCT}%)`,
      subtitle: viaProvider ? "Charged to the client — goes to the provider's card processor" : "Charged to the client",
      details: [`${CARD_FEE_PCT}% of $${total.toLocaleString("en-US")} MXN`],
      total: cardFee,
      people,
      meta: { date, currency: "MXN", manual_cost: viaProvider ? String(cardFee) : "0" },
    });
  }

  // Stripe / Wise / the bank converted the client's dollars at their own rate, not the one we quoted at:
  // the difference is its own line after the card fee, so our prices and the 5% stay as
  // quoted and the total equals what Stripe charged.
  const usdPay = USD_METHODS.includes(input.paymentMethod ?? "");
  const fxPay = usdPay || input.paymentMethod === "Cash"; // cash can be dollars too
  const fx = fxPay ? Math.round(Number(input.fxGain) || 0) : 0;
  if (fx) {
    items.push({
      id: "fx",
      kind: "activity",
      title: fx > 0 ? "Exchange-rate gain" : "Exchange-rate loss",
      subtitle: input.paymentMethod === "Cash" ? "Dollars paid in cash vs our rate" : `${input.paymentMethod}'s exchange rate vs ours`,
      details: [
        `Quoted $${(total + cardFee).toLocaleString("en-US")} MXN${input.fxRate ? ` at ${input.fxRate} MXN/USD` : ""}`,
        ...(input.paidCurrency === "USD" && input.paidAmount && input.paidRate ? [`Client paid ${input.paidAmount} USD at ${input.paidRate}`] : []),
      ],
      total: fx,
      people,
      meta: { date, currency: "MXN", manual_cost: "0", fx: "1" },
    });
  }

  // Came from: an affiliate partner → stamped as referrer (commission).
  const source = input.source?.trim() || "WhatsApp / direct";
  const affiliate = matchPartner(source, await getPartners());
  const acct: Record<string, unknown> = { source };
  // Stripe's fee — or Wise's / PayPal's / the bank's for those payments.
  if (usdPay && (input.stripeFee ?? 0) > 0) acct.fee = Math.round(input.stripeFee!);
  if (usdPay && (input.bankFee ?? 0) > 0) acct.bankFee = Math.round(input.bankFee!);
  if (fxPay && Number(input.paidAmount) > 0) {
    acct.paidAmount = Number(input.paidAmount);
    acct.paidCurrency = input.paidCurrency === "MXN" ? "MXN" : "USD";
    if (acct.paidCurrency === "USD" && Number(input.paidRate) > 0) acct.paidRate = Number(input.paidRate);
  }
  const ref = input.paymentMethod === "Stripe" ? parseStripeRef(input.stripeRef) : "";
  if (ref) acct.stripeRef = ref;
  if (parts.length) acct.parts = parts;
  if (fxPay && Number(input.fxRate) > 0) acct.fxRate = Number(input.fxRate);
  return { items, total: total + cardFee + fx, referrer: affiliate?.affiliate ? affiliate.id : null, acct };
}

/* A customized package: one line per activity, each on its own date (so the
   calendar shows what happens each day) with its own price, cost and provider.
   The price is the sum of the lines; each provider's cost becomes their part
   of the supplier split, so Accounting knows who is owed what. */
async function buildCustomPackage(input: OrderInput, keepMeta: Record<string, string>): Promise<{ error: string } | Built> {
  if (!input.customerName?.trim()) return { error: "Customer name is required." };
  const acts = (input.activities ?? [])
    .map((a) => ({
      name: a.name.trim(), date: a.date, price: Math.max(0, Math.round(Number(a.price) || 0)),
      cost: Math.max(0, Math.round(Number(a.cost) || 0)), performedBy: a.performedBy.trim(), note: a.note.trim(),
    }))
    .filter((a) => a.name || a.date || a.price || a.cost);
  const trs = cleanTransfers(input.transfers);
  if (!acts.length && !trs.length) return { error: "Add at least one activity." };
  if (acts.some((a) => !a.name || !a.date)) return { error: "Each activity needs a name and a date." };
  if (trs.some((t) => !t.date)) return { error: "Each airport transfer needs a date." };
  const total = acts.reduce((t, a) => t + a.price, 0) + trs.reduce((t, x) => t + x.price, 0);
  if (!(total > 0)) return { error: "Enter the activity prices." };
  acts.sort((x, y) => x.date.localeCompare(y.date));
  const people = Math.max(1, input.people || 1);
  const pkgName = input.title?.trim() || "Customized package";
  // Transfers are package lines too (price + cost count in the package); meta.transfer marks them.
  const lines = [
    ...acts,
    ...trs.map((t) => ({
      name: t.kind === "dropoff" ? "Airport drop-off" : "Airport pickup", date: t.date, price: t.price, cost: t.cost,
      performedBy: t.provider, note: [t.flight && `Flight ${t.flight}`, t.time, t.place].filter(Boolean).join(" · "), transfer: t,
    })),
  ].sort((x, y) => x.date.localeCompare(y.date)); // first date = the booking's date
  const items: Record<string, unknown>[] = lines.map((a, i) => ({
    id: `c${i + 1}`,
    kind: "package",
    title: a.name,
    subtitle: pkgName,
    details: [
      a.date,
      `${people} ${people === 1 ? "person" : "people"}`,
      ...(a.performedBy ? [`Performed by: ${a.performedBy}`] : []),
      ...(a.note ? [a.note] : []),
      `Our cost: $${a.cost.toLocaleString("en-US")} MXN`,
    ],
    total: a.price,
    people,
    meta: {
      ...(i === 0 ? keepMeta : {}),
      pkgId: "custom",
      custom_pkg: pkgName,
      date: a.date,
      currency: "MXN",
      manual_cost: String(a.cost),
      ...(a.performedBy ? { performed_by: a.performedBy } : {}),
      ...(a.note ? { note: a.note } : {}),
      ...("transfer" in a && a.transfer ? { transfer: JSON.stringify(a.transfer) } : {}),
    },
  }));
  const parts = lines.filter((a) => a.performedBy && a.cost > 0).map((a) => ({ partner: a.performedBy, what: a.name, cost: a.cost }));
  return finishOrder(input, items, total, people, lines[0].date, parts);
}

const cleanTransfers = (list: PackageTransfer[] | undefined): PackageTransfer[] =>
  (list ?? [])
    .map((t) => ({
      ...(t.id ? { id: t.id } : {}),
      kind: t.kind === "dropoff" ? ("dropoff" as const) : ("pickup" as const), date: t.date || "",
      flight: t.flight?.trim() || "", time: t.time?.trim() || "", place: t.place?.trim() || "", provider: t.provider?.trim() || "",
      price: Math.max(0, Math.round(Number(t.price) || 0)), cost: Math.max(0, Math.round(Number(t.cost) || 0)),
      collects: Math.max(0, Math.round(Number(t.collects) || 0)),
    }))
    .filter((t) => t.date || t.flight || t.price || t.cost);

/** The package's transfers → jobs on the Airport transfers page (driver PDF,
    calendar, reminders), marked acct.inPackage so Accounting doesn't count
    their price twice. Step 1 (before saving the order) matches each line to
    its job: its own, or one already added by hand for this client on that date
    (taken over, not duplicated). Step 2 (after) writes them; a transfer removed
    from the package is closed. */
type TransferPlan = { trs: (PackageTransfer & { id: string; reopen: boolean; acct: Record<string, unknown> | null; isNew: boolean })[]; dropped: string[] };

async function planTransfers(orderId: string | null, input: OrderInput): Promise<TransferPlan> {
  const trs = input.kind === "custom" ? cleanTransfers(input.transfers) : [];
  const name = input.customerName.trim().replace(/[,()*%]/g, " ");
  const { data } = await createAdminClient()
    .from("tutcasa_transfers")
    .select("transfer_id, travel_date, status, acct, provider, flight_number, flight_time, home, driver_collects")
    .or(`acct->>inPackage.eq.${orderId ?? "-"},and(full_name.ilike.${name},transfer_id.like.manual-%)`);
  const rows = (data ?? []) as {
    transfer_id: string; travel_date: string | null; status: string; acct: Record<string, unknown> | null;
    provider: string | null; flight_number: string | null; flight_time: string | null; home: string | null; driver_collects: number | null;
  }[];
  const mineOf = (r: (typeof rows)[number]) => Boolean(orderId) && r.acct?.inPackage === orderId;
  const kept = new Set<string>();
  const out: TransferPlan["trs"] = trs.map((t, i) => {
    const r = rows.find((x) => x.transfer_id === t.id && mineOf(x)) ?? rows.find((x) => !x.acct?.inPackage && !kept.has(x.transfer_id) && x.travel_date === t.date);
    const id = r?.transfer_id ?? `manual-${Date.now() + i}`;
    kept.add(id);
    // Left blank in the package → keep what the existing transfer already has.
    return {
      ...t, id, isNew: !r, reopen: r?.status === "closed", acct: r?.acct ?? null,
      provider: t.provider || r?.provider || "", flight: t.flight || r?.flight_number || "", time: t.time || r?.flight_time || "",
      place: t.place || r?.home || "", collects: t.collects || Number(r?.driver_collects) || 0,
    };
  });
  return { trs: out, dropped: rows.filter((r) => mineOf(r) && !kept.has(r.transfer_id) && r.status !== "done").map((r) => r.transfer_id) };
}

async function writeTransfers(orderId: string, input: OrderInput, plan: TransferPlan) {
  if (!plan.trs.length && !plan.dropped.length) return;
  const supabase = createAdminClient();
  const people = Math.max(1, input.people || 1);
  for (const t of plan.trs) {
    const { frozen: _fz, ...acct } = t.acct ?? {};
    const row = {
      full_name: input.customerName.trim(), travel_date: t.date, kind: t.kind, flight_number: t.flight || null, flight_time: t.time || null,
      home: t.place || null, provider: t.provider || null, price: t.price || null, driver_collects: t.collects || null,
      adults: people, kids: 0, passengers: people, guest_phone: input.customerPhone?.trim() || null,
      payment_method: input.paymentMethod?.trim() || null,
      acct: { ...acct, inPackage: orderId, source: input.source?.trim() || "WhatsApp / direct" },
      updated_at: new Date().toISOString(),
    };
    if (t.isNew) await supabase.from("tutcasa_transfers").insert({ ...row, transfer_id: t.id, ref: `MAN-${t.id.slice(-4)}`, status: "confirmed" });
    else await supabase.from("tutcasa_transfers").update({ ...row, ...(t.reopen ? { status: "confirmed" } : {}) }).eq("transfer_id", t.id);
  }
  if (plan.dropped.length) await supabase.from("tutcasa_transfers").update({ status: "closed" }).in("transfer_id", plan.dropped);
  revalidatePath("/admin/tutcasa-transfers");
}

export async function createManualOrder(input: OrderInput): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminRequest())) return { ok: false, error: "Not signed in." };
  const plan = await planTransfers(null, input);
  const built = await buildManualOrder({ ...input, transfers: plan.trs });
  if ("error" in built) return { ok: false, error: built.error };
  const supabase = createAdminClient();
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = `AMN-${Math.floor(100000 + Math.random() * 900000)}`;
    const { error } = await supabase.from("orders").insert({
      id,
      status: "Confirmed",
      source: "manual",
      items: built.items,
      subtotal: built.total,
      discount: 0,
      total: built.total,
      payment_method: input.paymentMethod?.trim() || "Manual (offline)",
      customer_name: input.customerName.trim(),
      customer_email: input.customerEmail?.trim() || "",
      customer_whatsapp: input.customerPhone?.trim() || null,
      notes: input.notes?.trim() || null,
      consent: true,
      consent_at: new Date().toISOString(),
      referrer: built.referrer,
      acct: built.acct,
    });
    if (!error) {
      await writeTransfers(id, input, plan);
      revalidatePath("/admin/orders");
      revalidatePath("/admin");
      return { ok: true };
    }
    if (error.code !== "23505") {
      console.error("createManualOrder:", error.message);
      return { ok: false, error: "Couldn't save the order. Please try again." };
    }
  }
  return { ok: false, error: "Couldn't save the order. Please try again." };
}

/** Edit any order, whatever its status. Manual and TutCasa orders are rebuilt
    from the form; website orders keep their paid items and price — only the
    customer details and accounting info change. */
export async function updateOrder(id: string, input: OrderInput): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminRequest())) return { ok: false, error: "Not signed in." };
  if (!input.customerName?.trim()) return { ok: false, error: "Customer name is required." };
  const supabase = createAdminClient();
  const { data: order } = await supabase.from("orders").select("source, items, acct").eq("id", id).maybeSingle();
  if (!order) return { ok: false, error: "Order not found." };
  const prevAcct = (order.acct as Record<string, unknown>) ?? {};
  const customer = {
    customer_name: input.customerName.trim(),
    customer_email: input.customerEmail?.trim() ?? "",
    customer_whatsapp: input.customerPhone?.trim() || null,
    notes: input.notes?.trim() || null,
  };

  let patch: Record<string, unknown>;
  let plan: TransferPlan | null = null;
  if (order.source === "manual" || order.source === "tutcasa") {
    // Keep link fields (e.g. the TutCasa booking id) from the old main line.
    const oldMeta = ((order.items as { meta?: Record<string, string> }[])?.[0]?.meta ?? {}) as Record<string, string>;
    const keep: Record<string, string> = oldMeta.tutcasa_booking_id ? { tutcasa_booking_id: oldMeta.tutcasa_booking_id } : {};
    plan = await planTransfers(id, input);
    const built = await buildManualOrder({ ...input, transfers: plan.trs }, keep);
    if ("error" in built) return { ok: false, error: built.error };
    // The form now owns price, cost, provider and fee: drop older overrides.
    // …and the frozen accounting snapshot, so the edited booking re-freezes with its new numbers.
    const { fee: _fee, feeExact: _fx, cost: _c, provider: _p, charged: _ch, received: _r, net: _n, stripeRef: _sr, parts: _pt, frozen: _fz, fxRate: _fr, bankFee: _bf, paidAmount: _pa, paidCurrency: _pc, paidRate: _prt, ...rest } = prevAcct;
    patch = {
      ...customer,
      items: built.items,
      subtotal: built.total,
      discount: 0,
      total: built.total,
      payment_method: input.paymentMethod?.trim() || "Manual (offline)",
      referrer: built.referrer,
      acct: { ...rest, ...built.acct },
    };
  } else {
    const source = input.source?.trim() || "Website";
    const affiliate = matchPartner(source, await getPartners());
    const { cost: _c, provider: _p, parts: _pt, frozen: _fz, ...rest } = prevAcct;
    const parts = cleanParts(input.parts);
    const acct: Record<string, unknown> = {
      ...rest,
      source,
      ...(input.costMXN && input.costMXN > 0 ? { cost: Math.round(input.costMXN) } : {}),
      ...(input.performedBy?.trim() ? { provider: input.performedBy.trim() } : {}),
      ...(parts.length ? { parts } : {}),
    };
    patch = { ...customer, referrer: affiliate?.affiliate ? affiliate.id : null, acct };
  }
  const { error } = await supabase.from("orders").update(patch).eq("id", id);
  if (error) {
    console.error("updateOrder:", error.message);
    return { ok: false, error: "Couldn't save. Please try again." };
  }
  if (plan) await writeTransfers(id, input, plan);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath("/admin/accounting");
  return { ok: true };
}

/** Manual order form: read a Stripe payment so the form can fill itself —
    what the client paid, what Stripe kept and what we received (MXN). */
export async function lookupStripePayment(input: string): Promise<{ ok: true; charged: number; fee: number; received: number } | { ok: false; error: string }> {
  if (!(await isAdminRequest())) return { ok: false, error: "Not signed in." };
  const ref = parseStripeRef(input);
  if (!ref) return { ok: false, error: "That doesn't look like a Stripe payment ID (pi_… or ch_…)." };
  if (!stripeConfigured) return { ok: false, error: "Stripe isn't connected here." };
  try {
    const bt = await stripePaymentBT(ref);
    if (!bt) return { ok: false, error: "Stripe has no settled amount for this payment yet." };
    return { ok: true, charged: Math.round(bt.amount / 100), fee: Math.round(bt.fee / 100), received: Math.round(bt.net / 100) };
  } catch {
    return { ok: false, error: "Stripe couldn't find this payment. Check the ID." };
  }
}
