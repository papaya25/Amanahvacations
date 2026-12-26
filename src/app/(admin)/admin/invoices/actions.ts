"use server";

import { revalidatePath } from "next/cache";
import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminRequest } from "@/lib/adminAuth.server";
import { getPublicContent } from "@/lib/content/site";
import type { CartItem } from "@/lib/cart";
import {
  FIRST_FOLIO, RESERVATION_DEFAULT, STANDARD_NOTES, blankDoc, shortDate, todayMx,
  type DocData, type DocKind, type DocLang, type DocRow, type Pair,
} from "@/lib/invoiceDoc";

type Res = { ok: boolean; error?: string; id?: string };
const NOT_IN = { ok: false, error: "Not signed in." };

export async function listDocuments(): Promise<DocRow[]> {
  if (!(await isAdminRequest())) return [];
  const { data } = await createAdminClient()
    .from("documents")
    .select("id, kind, folio, order_id, data, updated_at")
    .order("updated_at", { ascending: false })
    .limit(500);
  return (data ?? []) as DocRow[];
}

export async function getDocument(id: string): Promise<DocRow | null> {
  if (!(await isAdminRequest())) return null;
  const { data } = await createAdminClient().from("documents").select("id, kind, folio, order_id, data, updated_at").eq("id", id).maybeSingle();
  return (data as DocRow) ?? null;
}

/** Insert; invoices take the next AV folio (retry if two are made at once). */
async function insertDoc(kind: DocKind, data: DocData, orderId: string | null = null): Promise<Res> {
  const supabase = createAdminClient();
  for (let attempt = 0; attempt < 3; attempt++) {
    let folio: number | null = null;
    if (kind === "invoice") {
      const { data: top } = await supabase.from("documents").select("folio").not("folio", "is", null).order("folio", { ascending: false }).limit(1);
      folio = Math.max(FIRST_FOLIO - 1, top?.[0]?.folio ?? 0) + 1;
    }
    const { data: row, error } = await supabase.from("documents").insert({ kind, folio, order_id: orderId, data }).select("id").single();
    if (!error) {
      revalidatePath("/admin/invoices");
      return { ok: true, id: row.id };
    }
    if (error.code !== "23505") return { ok: false, error: error.message };
  }
  return { ok: false, error: "Couldn't get a folio number. Please try again." };
}

export async function createDocument(kind: DocKind): Promise<Res> {
  if (!(await isAdminRequest())) return NOT_IN;
  return insertDoc(kind, blankDoc(kind));
}

/** One click from a booking: everything the order already knows is filled in. */
export async function createFromOrder(orderId: string): Promise<Res> {
  if (!(await isAdminRequest())) return NOT_IN;
  const supabase = createAdminClient();
  const { data: existing } = await supabase.from("documents").select("id").eq("order_id", orderId).eq("kind", "invoice").limit(1);
  if (existing?.[0]) return { ok: true, id: existing[0].id };
  const { data: o } = await supabase
    .from("orders")
    .select("id, status, items, total, payment_method, customer_name, customer_whatsapp, notes")
    .eq("id", orderId)
    .maybeSingle();
  if (!o) return { ok: false, error: "Booking not found." };
  const cur = await getPublicContent("currency", { defaultCurrency: "USD", rateUSD: 17.5, rateEUR: 19.5 });
  return insertDoc("invoice", docFromOrder(o as OrderLite, cur.rateUSD > 0 ? cur.rateUSD : 17.5), orderId);
}

type OrderLite = {
  status: string; items: CartItem[]; total: number; payment_method: string;
  customer_name: string; customer_whatsapp: string | null; notes: string | null;
};

function docFromOrder(o: OrderLite, rateUSD: number): DocData {
  const items = o.items ?? [];
  const isFee = (i: CartItem) => i.title.startsWith("Card payment fee");
  const main = items.find((i) => !isFee(i) && i.kind !== "stay") ?? items[0];
  const m = (main?.meta ?? {}) as Record<string, string>;
  const date = m.date || m.checkin || "";
  const people = Math.max(1, ...items.map((i) => i.people || 1));
  const pkg = Boolean(m.pkgId && m.pkgId !== "tour");
  const kindLabel = pkg ? "Package" : m.activity_id ? "Park" : "Tour";
  const title = main?.title ?? "";
  const tbc = "To be confirmed";
  const paid = o.status.startsWith("Paid") || o.status === "Completed";
  // The Stripe exchange-rate gain is ours, not the client's: leave it out.
  const fx = items.filter((i) => i.meta?.fx).reduce((s, i) => s + (Number(i.total) || 0), 0);
  const lines = items.filter((i) => i !== main && !i.meta?.fx);
  const payment: Pair[] = [
    ...(lines.length ? [{ label: title, value: `${(Number(main?.total) || 0).toLocaleString("en-US")} MXN` }] : []),
    ...lines.map((i) => ({ label: isFee(i) ? "Card fee (5%)" : i.title, value: `${(Number(i.total) || 0).toLocaleString("en-US")} MXN` })),
    ...(o.payment_method && o.payment_method !== "Manual (offline)" ? [{ label: "Method", value: o.payment_method }] : []),
  ];
  return {
    ...blankDoc("invoice"),
    client: o.customer_name,
    issued: todayMx(),
    greeting: `Dear ${o.customer_name}, your ${title} ${pkg ? "trip" : "day"} is reserved.`,
    service: title,
    sub: m.custom ? `Customized: ${m.custom}` : main?.subtitle && main.subtitle !== "Added manually" ? main.subtitle : "Private transportation included",
    route: pkg ? [] : [{ label: "Pick-up", value: tbc }, { label: kindLabel, value: title }, { label: "Return", value: tbc }],
    facts: pkg
      ? [{ label: "Check-in", value: shortDate(date) }, { label: "Guests", value: String(people) }]
      : [{ label: "Date", value: shortDate(date) }, { label: "Pick-up", value: "TBC" }, { label: "Guests", value: String(people) }],
    guests: [
      { label: "Name", value: o.customer_name },
      ...(o.customer_whatsapp ? [{ label: "Phone", value: o.customer_whatsapp }] : []),
      { label: "Passengers", value: String(people) },
    ],
    pickup: [
      { label: "Pick-up place", value: tbc },
      { label: "Pick-up time", value: tbc },
      { label: "Return to", value: tbc },
      { label: "Transportation", value: "Round trip included" },
    ],
    totalMXN: Math.round(o.total - fx),
    totalUSD: Math.round((o.total - fx) / rateUSD),
    payment,
    status: paid ? "Paid" : "Pending",
    reservation: RESERVATION_DEFAULT.map((r) => (r.label === "Observations" && o.notes ? { ...r, value: o.notes } : r)),
    notes: STANDARD_NOTES,
  };
}

export async function saveDocument(id: string, data: DocData): Promise<Res> {
  if (!(await isAdminRequest())) return NOT_IN;
  const { error } = await createAdminClient().from("documents").update({ data, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/admin/invoices");
  return error ? { ok: false, error: error.message } : { ok: true, id };
}

/** The client said yes: the quote becomes a booking confirmation with the next folio. */
export async function quoteToInvoice(id: string): Promise<Res> {
  if (!(await isAdminRequest())) return NOT_IN;
  const doc = await getDocument(id);
  if (!doc) return { ok: false, error: "Not found." };
  const data: DocData = {
    ...doc.data,
    issued: todayMx(),
    greeting: doc.data.greeting.replace(/,? planned day by day\.?$/, ", is reserved."),
    stubLabel: "Folio",
    stubText: "",
    status: doc.data.status || "Pending",
  };
  return insertDoc("invoice", data, doc.order_id);
}

export async function deleteDocument(id: string): Promise<Res> {
  if (!(await isAdminRequest())) return NOT_IN;
  const { error } = await createAdminClient().from("documents").delete().eq("id", id);
  revalidatePath("/admin/invoices");
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* Language switch: Claude translates every typed text of the document
   (names, places, flights, phones, amounts stay as they are). */
const PAIRS = { type: "array", items: { type: "object", properties: { label: { type: "string" }, value: { type: "string" } }, required: ["label", "value"] } };
const TEXT_KEYS = ["greeting", "eyebrow", "service", "sub", "stubLabel", "stubText", "pickupTitle"] as const;
const PAIR_KEYS = ["route", "facts", "guests", "pickup", "payment", "reservation"] as const;
const TRANSLATE_TOOL: Anthropic.Tool = {
  name: "translated_document",
  description: "The same document with every text translated.",
  input_schema: {
    type: "object",
    properties: {
      ...Object.fromEntries(TEXT_KEYS.map((k) => [k, { type: "string" }])),
      ...Object.fromEntries(PAIR_KEYS.map((k) => [k, PAIRS])),
      schedule: { type: "array", items: { type: "object", properties: { title: { type: "string" }, desc: { type: "string" }, durLabel: { type: "string" }, dur: { type: "string" } }, required: ["title", "desc", "durLabel", "dur"] } },
      notes: { type: "array", items: { type: "string" } },
    },
    required: [...TEXT_KEYS, ...PAIR_KEYS, "schedule", "notes"],
  },
};

export async function translateDocument(data: DocData, lang: DocLang): Promise<{ ok: true; data: DocData } | { ok: false; error: string }> {
  if (!(await isAdminRequest())) return { ok: false, error: "Not signed in." };
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "The AI isn't connected here." };
  const src = {
    ...Object.fromEntries(TEXT_KEYS.map((k) => [k, data[k]])),
    ...Object.fromEntries(PAIR_KEYS.map((k) => [k, data[k]])),
    schedule: data.schedule.map(({ title, desc, durLabel, dur }) => ({ title, desc, durLabel, dur })),
    notes: data.notes,
  };
  try {
    const res = await new Anthropic().messages.create({
      model: "claude-opus-4-8",
      max_tokens: 8000,
      tools: [TRANSLATE_TOOL],
      tool_choice: { type: "tool", name: TRANSLATE_TOOL.name },
      messages: [{
        role: "user",
        content:
          `Translate this Amanah Vacations booking document (private tours in the Riviera Maya, Mexico) into ${lang === "es" ? "Mexican Spanish (use \"tú\", warm and professional)" : "English"}. ` +
          "Translate every label and value, dates included (e.g. \"Thu, Nov 19, 2026\" ↔ \"jue, 19 nov 2026\"). Keep unchanged: people's names, hotel and place names, " +
          "flight numbers, phone numbers, emails, amounts, currency codes (MXN, USD) and \"AV\" folio numbers. Keep well-known tour names recognisable. " +
          "Keep exactly the same number of items, in the same order. Text already in the target language stays as it is.\n\n" +
          JSON.stringify(src),
      }],
    });
    const use = res.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (!use) return { ok: false, error: "The AI couldn't translate it." };
    const t = use.input as typeof src & { schedule: Pick<DocData["schedule"][number], "title" | "desc" | "durLabel" | "dur">[] };
    return {
      ok: true,
      data: {
        ...data,
        ...t,
        // Dates of the days are kept; only their texts change.
        schedule: data.schedule.map((s, i) => ({ ...s, ...(t.schedule?.[i] ?? {}) })),
        lang,
      },
    };
  } catch (e) {
    console.error("translateDocument:", e instanceof Error ? e.message : e);
    return { ok: false, error: "The AI couldn't translate it. Try again." };
  }
}
