import "server-only";

/* Data builders for the Profits tabs: per-service margins (tab 2) and sales
   statistics (tab 3). Reads the same sources the site sells from, so the
   numbers always match what customers actually see. */

import { createAdminClient, adminConfigured } from "@/lib/supabase/admin";
import { getAllPackages } from "@/lib/content/packages";
import { getSavedTours } from "@/lib/content/tours";
import { getSavedAddons, getSavedTransfers } from "@/lib/content/addons";
import { TOURS, parseTierPrices } from "@/app/(public)/[locale]/tours/data";
import { ACTIVITIES, PKG_TIERS, type PkgId } from "@/app/(public)/[locale]/packages/data";
import type { OrderRow } from "../dashboard-data";
import type { CartItem } from "@/lib/cart";
import { seatPax, transferCostId } from "@/lib/accounting";

export type CostRow = {
  id: string;
  name: string;
  category: string;
  cost: number;
  /** Tour rows: supplier cost (total per group) keyed by group size. */
  tiers?: Record<string, number>;
};
export type CostsContent = { taxRate: number; rows: CostRow[] };

export async function getCosts(): Promise<CostsContent> {
  // The "costs" section is PRIVATE (excluded from public row-level security),
  // so it must be read with the service-role client — the anon client that
  // getSavedContent uses always comes back empty for it.
  if (!adminConfigured) return { taxRate: 30, rows: [] };
  const { data } = await createAdminClient()
    .from("site_content")
    .select("data")
    .eq("key", "costs")
    .maybeSingle();
  const saved = (data?.data ?? null) as Partial<CostsContent> | null;
  return { taxRate: saved?.taxRate ?? 30, rows: saved?.rows ?? [] };
}

/** Cost of one booked item, from the admin's cost table (null = no cost set). */
export function itemCost(item: CartItem, rows: CostRow[]): number | null {
  // Manual bookings carry the real cost the admin entered — it wins.
  if (item.meta?.manual_cost !== undefined) return Number(item.meta.manual_cost) || 0;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const people = Math.max(1, item.people || 1);
  if (item.title === "Private Airport Transfer") {
    const row = byId.get(transferCostId(people));
    return row ? row.cost : null; // per group
  }
  const key = item.meta?.tour_key || item.meta?.pkgId || item.meta?.activity_id || "";
  const row = byId.get(COST_ID_ALIASES[key] ?? key);
  if (!row) return null;
  // Tours/packages are costed per group size; use that tier when it exists.
  const tier = Number(row.tiers?.[String(people)]) || 0;
  if (tier > 0) return tier;
  return row.cost > 0 ? row.cost * people : null; // per person
}

/* Some catalogue ids differ from the ids used in the Costs editor. */
const COST_ID_ALIASES: Record<string, string> = {
  cancun: "cancun-city", // add-on "Cancún City Tour"
};

/* ── Tab 2: per-service margins ─────────────────────────────────────────── */

export type MarginRow = {
  category: "Package" | "Tour" | "Add-on" | "Transfer";
  name: string;
  unit: string; // what the price is per ("person", "group", ...)
  price: number | null; // effective selling price (offer wins); null = on request
  cost: number | null; // null = not set in the Costs section
};

export async function getServiceMargins(): Promise<MarginRow[]> {
  const [costs, pkgs, tours, addons, transfers] = await Promise.all([
    getCosts(),
    getAllPackages(),
    getSavedTours(),
    getSavedAddons(),
    getSavedTransfers(),
  ]);
  const costById = new Map(costs.rows.map((r) => [r.id, r.cost]));
  const costOf = (id: string): number | null => {
    const key = COST_ID_ALIASES[id] ?? id;
    const c = costById.get(key);
    return c === undefined || c === 0 ? null : c;
  };
  const effective = (price: number, offer?: number) =>
    offer && offer > 0 && offer < price ? offer : price;

  const rows: MarginRow[] = [];

  /* Packages are priced AND costed per group size (rate card v2) — one margin
     row per tier, mirroring the tours below. Falls back to the flat per-person
     row for packages without tiers (e.g. VIP shows on request). */
  const costTiersById = new Map(
    costs.rows.filter((r) => r.tiers).map((r) => [r.id, r.tiers as Record<string, number>])
  );
  for (const p of pkgs ?? []) {
    const tiers = parseTierPrices(p.prices ?? undefined) ?? PKG_TIERS[p.id as PkgId] ?? null;
    if (tiers) {
      const ct = costTiersById.get(p.id);
      for (const pax of Object.keys(tiers).map(Number).sort((a, b) => a - b)) {
        const tierCost = Number(ct?.[String(pax)]) || 0;
        rows.push({
          category: "Package",
          name: `${p.name} — ${pax} people`,
          unit: "group",
          price: tiers[pax],
          cost: tierCost > 0 ? tierCost : null,
        });
      }
    } else {
      rows.push({
        category: "Package",
        name: p.name,
        unit: "person",
        price: p.price > 0 ? effective(p.price, p.offer) : null,
        cost: costOf(p.id),
      });
    }
  }

  /* Tours are priced AND costed per group size — one margin row per tier
     (e.g. "Chichen Itza & Valladolid — 4 people"), so Maher sees the real
     margin at every group size. Tour cost rows hold their tiers in the Costs
     section's `tiers` map. */
  const tourCostTiers = new Map(
    costs.rows.filter((r) => r.tiers).map((r) => [r.id, r.tiers as Record<string, number>])
  );
  const tourList =
    tours ??
    TOURS.map((t) => ({
      key: t.key ?? t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: t.name,
      price: t.price ?? 0,
      offer: t.offer ?? 0,
      prices: t.groupPrices
        ? Object.fromEntries(Object.entries(t.groupPrices).map(([k, v]) => [String(k), v]))
        : undefined,
      onreq: !!t.onreq,
    }));
  for (const t of tourList) {
    const tiers = t.onreq ? null : parseTierPrices(t.prices);
    if (tiers) {
      const costTiers = tourCostTiers.get(COST_ID_ALIASES[t.key] ?? t.key);
      for (const pax of Object.keys(tiers).map(Number).sort((a, b) => a - b)) {
        const tierCost = Number(costTiers?.[String(pax)]) || 0;
        rows.push({
          category: "Tour",
          name: `${t.name} — ${pax} people`,
          unit: "group",
          price: tiers[pax],
          cost: tierCost > 0 ? tierCost : null,
        });
      }
    } else {
      rows.push({
        category: "Tour",
        name: t.name,
        unit: "person",
        price: t.onreq || t.price <= 0 ? null : effective(t.price, t.offer),
        cost: costOf(t.key),
      });
    }
  }

  const addonList =
    addons ??
    ACTIVITIES.map((a) => ({
      id: a.id,
      name: a.name,
      price: a.price ?? 0,
      offer: 0,
      onRequest: a.price === null,
    }));
  for (const a of addonList) {
    rows.push({
      category: "Add-on",
      name: a.name,
      unit: "person",
      price: a.onRequest || a.price <= 0 ? null : effective(a.price, a.offer ?? 0),
      cost: costOf(a.id),
    });
  }

  // Cost is per seated group size; the selling price has four tiers (1–3, 4–6, 7–8, 9+).
  const tiers = transfers?.tiers ?? [];
  ([[1, "1 person"], [2, "2 people"], [3, "3 people"], [4, "4–6 people"], [7, "7–8 people"], [9, "9+ people"]] as const).forEach(([pax, label]) => {
    const sell = (tiers[pax <= 3 ? 0 : pax <= 6 ? 1 : pax <= 8 ? 2 : 3] ?? tiers[tiers.length - 1])?.price;
    rows.push({
      category: "Transfer",
      name: `Airport Transfer — ${label}`,
      unit: "group",
      price: sell && sell > 0 ? sell : null,
      cost: costOf(transferCostId(pax)),
    });
  });

  return rows;
}

/* ── Tab 3: sales statistics ────────────────────────────────────────────── */

/** Orders that represent real sales for statistics: everything except
    cancelled orders and online payments that were never completed. */
export const isRealizedSale = (o: OrderRow) =>
  o.status !== "Cancelled" && o.status !== "Pending payment";

export type SoldLine = {
  name: string;
  units: number; // bookings containing it
  revenue: number; // MXN actually charged (0 for on-request items)
  people: number; // total travelers across bookings
};

export type SalesStats = {
  packages: SoldLine[];
  tours: SoldLine[];
  addons: SoldLine[]; // revenue is estimated from catalogue prices
  transfersRequested: number;
  totalOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
  avgGroupSize: number;
  avgLeadDays: number | null; // order date → travel date
  paymentSplit: { method: string; count: number }[];
  promoUse: { code: string; count: number; discount: number }[];
};

export function buildSalesStats(orders: OrderRow[]): SalesStats {
  const sales = orders.filter(isRealizedSale);

  const addonPrice = new Map(
    ACTIVITIES.filter((a) => a.price !== null).map((a) => [a.id, a.price as number])
  );
  const addonName = new Map(ACTIVITIES.map((a) => [a.id, a.name]));

  const bump = (map: Map<string, SoldLine>, key: string, name: string, revenue: number, people: number) => {
    const line = map.get(key) ?? { name, units: 0, revenue: 0, people: 0 };
    line.units += 1;
    line.revenue += revenue;
    line.people += people;
    map.set(key, line);
  };

  const pkgMap = new Map<string, SoldLine>();
  const tourMap = new Map<string, SoldLine>();
  const addonMap = new Map<string, SoldLine>();
  let transfersRequested = 0;
  let peopleTotal = 0;
  let peopleOrders = 0;
  const leadDays: number[] = [];
  const payment = new Map<string, number>();
  const promos = new Map<string, { count: number; discount: number }>();

  for (const o of sales) {
    payment.set(o.payment_method, (payment.get(o.payment_method) ?? 0) + 1);
    if (o.promo_code) {
      const p = promos.get(o.promo_code) ?? { count: 0, discount: 0 };
      p.count += 1;
      p.discount += o.discount;
      promos.set(o.promo_code, p);
    }

    let orderPeople = 0;
    for (const it of o.items) {
      const people = Math.max(1, it.people || 1);

      if (it.title === "Private Airport Transfer") {
        transfersRequested += 1;
        continue;
      }
      if (it.kind === "package" || it.meta?.pkgId && it.meta.pkgId !== "tour") {
        const key = it.meta?.pkgId || it.title;
        bump(pkgMap, key, it.title, it.total, people);
        orderPeople = Math.max(orderPeople, people);
        // Add-ons bought inside this package (ids stored on the item).
        const ids = (it.meta?.addon_ids ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s && s !== "None");
        for (const id of ids) {
          const est = (addonPrice.get(id) ?? 0) * people;
          bump(addonMap, id, addonName.get(id) ?? id, est, people);
        }
      } else if (it.kind === "tour" || it.meta?.tour_key) {
        const key = it.meta?.tour_key || it.title;
        bump(tourMap, key, it.title, it.total, people);
        orderPeople = Math.max(orderPeople, people);
      }
      // Parks / activities / card fees are not add-ons: they're counted from the
      // accounting book (Profits → Sales stats), not here.

      const travelRaw = it.meta?.date || it.meta?.checkin;
      if (travelRaw) {
        const travel = Date.parse(travelRaw);
        const placed = Date.parse(o.created_at);
        if (!Number.isNaN(travel) && !Number.isNaN(placed) && travel > placed) {
          leadDays.push(Math.round((travel - placed) / 864e5));
        }
      }
    }
    if (orderPeople > 0) {
      peopleTotal += orderPeople;
      peopleOrders += 1;
    }
  }

  const totalRevenue = sales.reduce((s, o) => s + o.total, 0);
  const byRevenue = (a: SoldLine, b: SoldLine) => b.revenue - a.revenue || b.units - a.units;

  return {
    packages: [...pkgMap.values()].sort(byRevenue),
    tours: [...tourMap.values()].sort(byRevenue),
    addons: [...addonMap.values()].sort(byRevenue),
    transfersRequested,
    totalOrders: sales.length,
    totalRevenue,
    avgOrderValue: sales.length ? Math.round(totalRevenue / sales.length) : 0,
    avgGroupSize: peopleOrders ? Math.round((peopleTotal / peopleOrders) * 10) / 10 : 0,
    avgLeadDays: leadDays.length
      ? Math.round(leadDays.reduce((s, d) => s + d, 0) / leadDays.length)
      : null,
    paymentSplit: [...payment.entries()]
      .map(([method, count]) => ({ method, count }))
      .sort((a, b) => b.count - a.count),
    promoUse: [...promos.entries()]
      .map(([code, v]) => ({ code, ...v }))
      .sort((a, b) => b.count - a.count),
  };
}

/** Online payments started but never completed, older than an hour — the
    "abandoned checkout" list, with contact details for a follow-up promo. */
export function abandonedCheckouts(orders: OrderRow[]) {
  const cutoff = Date.now() - 60 * 60 * 1000;
  return orders.filter(
    (o) => o.status === "Pending payment" && Date.parse(o.created_at) < cutoff
  );
}

/* ── Airport transfer jobs (the /admin/tutcasa-transfers queue) ───────────
   These are NOT orders, so the order-based stats never saw them. Every
   confirmed/done job counts as a transfer "made": revenue = its price
   (0 for TutCasa's free arrival transfers — their cost is real either way),
   cost = the matching transfer cost tier by passenger count. */

export type TransferJobsLedger = {
  count: number;
  people: number;
  revenue: number;
  cost: number;
  profit: number;
  unpriced: number; // jobs with no price set (0 revenue, real cost)
  manual: number; // added by the admin (vs pushed by TutCasa)
  methods: Record<string, number>; // payment_method → count (when set)
  /** YYYY-MM (travel date) → that month's transfer revenue/cost. */
  perMonth: Record<string, { revenue: number; cost: number }>;
};

export async function getTransferJobsLedger(): Promise<TransferJobsLedger> {
  const empty: TransferJobsLedger = { count: 0, people: 0, revenue: 0, cost: 0, profit: 0, unpriced: 0, manual: 0, methods: {}, perMonth: {} };
  if (!adminConfigured) return empty;
  const supabase = createAdminClient();
  const [{ data }, costs] = await Promise.all([
    supabase
      .from("tutcasa_transfers")
      .select("transfer_id, passengers, adults, kids, kids_ages, price, status, travel_date, payment_method, acct")
      .in("status", ["confirmed", "done"]),
    getCosts(),
  ]);
  const costById = new Map(costs.rows.map((r) => [r.id, r.cost]));
  const tierCost = (pax: number): number => costById.get(transferCostId(pax)) || 0;
  const out: TransferJobsLedger = { ...empty, perMonth: {} };
  for (const t of data ?? []) {
    if ((t.acct as { inPackage?: string } | null)?.inPackage) continue; // counted in its package
    const rev = Number(t.price) || 0;
    const cost = tierCost(seatPax(t));
    out.count += 1;
    out.people += t.passengers ?? 0;
    out.revenue += rev;
    out.cost += cost;
    if (rev === 0) out.unpriced += 1;
    if (typeof t.transfer_id === "string" && t.transfer_id.startsWith("manual-")) out.manual += 1;
    if (typeof t.payment_method === "string" && t.payment_method) {
      out.methods[t.payment_method] = (out.methods[t.payment_method] ?? 0) + 1;
    }
    const m = typeof t.travel_date === "string" ? t.travel_date.slice(0, 7) : null;
    if (m) {
      out.perMonth[m] ??= { revenue: 0, cost: 0 };
      out.perMonth[m].revenue += rev;
      out.perMonth[m].cost += cost;
    }
  }
  out.profit = out.revenue - out.cost;
  return out;
}
