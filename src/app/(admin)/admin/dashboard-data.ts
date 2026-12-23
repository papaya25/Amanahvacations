import "server-only";

/* Data helpers for the admin dashboard. All reads go through the service
   client (pages are behind the admin login). */

import { createAdminClient } from "@/lib/supabase/admin";
import type { CartItem } from "@/lib/cart";

export type OrderRow = {
  id: string;
  created_at: string;
  status: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  payment_method: string;
  customer_name: string;
  customer_email: string;
  customer_whatsapp: string | null;
  promo_code: string | null;
  user_id: string | null;
  source: string | null; // null/'website' = online checkout; 'manual' = admin-added
};

export async function getAllOrders(): Promise<OrderRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,created_at,status,items,subtotal,discount,total,payment_method,customer_name,customer_email,customer_whatsapp,promo_code,user_id,source"
    )
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) {
    console.error("getAllOrders:", error.message);
    return [];
  }
  return (data as OrderRow[]) ?? [];
}

export type CustomerRow = {
  id: string;
  email: string;
  name: string;
  created_at: string;
  confirmed: boolean;
};

export async function getCustomers(): Promise<CustomerRow[]> {
  // Read accounts via a SECURITY DEFINER RPC (admin_list_customer_accounts)
  // instead of the GoTrue admin API: the new sb_secret_ key format authenticates
  // fine against PostgREST but is rejected by the auth admin endpoint. The RPC is
  // executable only by service_role, so visitors can never enumerate accounts.
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("admin_list_customer_accounts");
  if (error) {
    console.error("getCustomers:", error.message);
    return [];
  }
  return (data ?? []).map((u: { id: string; email: string | null; name: string | null; created_at: string; confirmed: boolean }) => ({
    id: u.id,
    email: u.email ?? "",
    name: u.name ?? "",
    created_at: u.created_at,
    confirmed: Boolean(u.confirmed),
  }));
}

/** Calendar events parsed from order items: tour dates and package check-ins. */
// date = YYYY-MM-DD; href = opens that exact booking
export type BookingEvent = { date: string; orderId: string; label: string; href?: string };

/** Confirmed airport transfers (TutCasa + manual) as calendar events. */
export async function getTransferEvents(): Promise<BookingEvent[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("tutcasa_transfers")
    .select("transfer_id, ref, full_name, travel_date, kind")
    .eq("status", "confirmed")
    .not("travel_date", "is", null);
  return (data ?? []).map((t) => ({
    date: t.travel_date as string,
    orderId: t.ref as string,
    label: `${t.kind === "dropoff" ? "🛫" : "🛬"} Transfer — ${t.full_name}`,
    href: `/admin/tutcasa-transfers?open=${encodeURIComponent(t.transfer_id as string)}`,
  }));
}

export function extractBookingEvents(orders: OrderRow[]): BookingEvent[] {
  const events: BookingEvent[] = [];
  const toKey = (raw: string | undefined): string | null => {
    if (!raw) return null;
    const t = Date.parse(raw);
    if (Number.isNaN(t)) return null;
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  for (const o of orders) {
    if (o.status === "Cancelled") continue;
    for (const it of o.items) {
      if (it.title.startsWith("Card payment fee")) continue; // a charge, not a service on that day
      if (it.meta?.transfer || it.meta?.fx) continue; // a package's airport transfer: shown as its transfer job
      const key = toKey(it.meta?.date) ?? toKey(it.meta?.checkin);
      if (key) events.push({ date: key, orderId: o.id, label: it.title, href: `/admin/orders?open=${encodeURIComponent(o.id)}` });
    }
  }
  return events;
}

export type VisitStats = {
  today: number;
  last7: number;
  total: number;
  countries: { code: string; count: number }[]; // last 30 days, top first
  ai: { name: string; count: number }[]; // visitors sent by AI assistants, last 30 days
  aiTotal: number; // since tracking began
};

/* Which AI assistant sent the visitor (from the referrer or the utm_source tag). */
const AI_SOURCES: [RegExp, string][] = [
  [/chatgpt|openai/i, "ChatGPT"],
  [/perplexity/i, "Perplexity"],
  [/gemini\.google|bard\.google/i, "Gemini"],
  [/copilot/i, "Copilot"],
  [/claude\.ai|anthropic/i, "Claude"],
  [/meta\.ai/i, "Meta AI"],
  [/grok|x\.ai/i, "Grok"],
  [/deepseek/i, "DeepSeek"],
  [/you\.com|phind/i, "Other AI"],
];
export const aiSourceOf = (referrer: string | null) => (referrer ? AI_SOURCES.find(([re]) => re.test(referrer))?.[1] ?? null : null);

export async function getVisitStats(): Promise<VisitStats> {
  const supabase = createAdminClient();
  const todayKey = new Date().toISOString().slice(0, 10);
  const since7 = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const since30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);

  const [todayRes, weekRes, totalRes, countryRes] = await Promise.all([
    supabase.from("visits").select("id", { count: "exact", head: true }).eq("day", todayKey),
    supabase.from("visits").select("id", { count: "exact", head: true }).gte("day", since7),
    supabase.from("visits").select("id", { count: "exact", head: true }),
    supabase.from("visits").select("country, referrer").gte("day", since30).limit(5000),
  ]);
  // ponytail: all-time AI scan reads every visit with a referrer — fine at this size, count in SQL if it grows.
  const { data: refRows } = await supabase.from("visits").select("referrer").not("referrer", "is", null).limit(20000);
  const aiTotal = (refRows ?? []).filter((r: { referrer: string | null }) => aiSourceOf(r.referrer)).length;
  const aiTally = new Map<string, number>();
  for (const row of (countryRes.data as { referrer: string | null }[] | null) ?? []) {
    const name = aiSourceOf(row.referrer);
    if (name) aiTally.set(name, (aiTally.get(name) ?? 0) + 1);
  }
  const ai = [...aiTally.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

  const tally = new Map<string, number>();
  for (const row of (countryRes.data as { country: string | null }[] | null) ?? []) {
    const code = row.country ?? "??";
    tally.set(code, (tally.get(code) ?? 0) + 1);
  }
  const countries = [...tally.entries()]
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    today: todayRes.count ?? 0,
    last7: weekRes.count ?? 0,
    total: totalRes.count ?? 0,
    countries,
    ai,
    aiTotal,
  };
}

/** ISO-2 country code → flag emoji ("MX" → 🇲🇽). */
export function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/i.test(code)) return "🌐";
  return String.fromCodePoint(
    ...code.toUpperCase().split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  );
}

export const fmtMXN = (n: number) => `$${n.toLocaleString("en-US")} MXN`;

/** True for orders that count as sales (everything except cancelled). */
export const isSale = (o: OrderRow) => o.status !== "Cancelled";
