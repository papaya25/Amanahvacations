"use server";

import Anthropic from "@anthropic-ai/sdk";
import { isAdminRequest } from "@/lib/adminAuth.server";
import { getDocument } from "../invoices/actions";
import { folioLabel } from "@/lib/invoiceDoc";

/* "Fill from an invoice": an invoice PDF/photo made anywhere, or a confirmation
   made in Admin → Invoices, read by Claude into the manual-order form's fields.
   Only what is ON the invoice — costs and drivers stay Maher's to fill. */

export type InvoiceFill = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  people: number;
  packageName: string;
  activities: { name: string; date: string; price: number }[];
  transfers: { kind: "pickup" | "dropoff"; date: string; flight: string; time: string; place: string; price: number }[];
  cardFeeIncluded: boolean;
  totalMXN: number;
  subtotalUSD: number;
  totalUSD: number;
  notes: string;
};

const TOOL: Anthropic.Tool = {
  name: "fill_booking",
  description: "The booking details read from the invoice.",
  input_schema: {
    type: "object",
    properties: {
      customerName: { type: "string" },
      customerPhone: { type: "string", description: "With country code if shown, else empty" },
      customerEmail: { type: "string" },
      people: { type: "integer", description: "Number of guests (adults + kids)" },
      packageName: { type: "string", description: "Name of the package / trip, or empty" },
      activities: {
        type: "array",
        description: "Each tour, activity, park, spa, dinner… (NOT airport transfers, NOT the card fee). Price in MXN for the whole group, before any 5% card fee; 0 if not shown per activity.",
        items: {
          type: "object",
          properties: { name: { type: "string" }, date: { type: "string", description: "YYYY-MM-DD or empty" }, price: { type: "number" } },
          required: ["name", "date", "price"],
        },
      },
      transfers: {
        type: "array",
        description: "ONLY airport transfers (to or from Cancún / Tulum airport): pickup = from the airport on arrival, dropoff = to the airport on departure. A hotel pick-up / drop-off for a tour is NOT a transfer — leave it out.",
        items: {
          type: "object",
          properties: {
            kind: { type: "string", enum: ["pickup", "dropoff"] },
            date: { type: "string", description: "YYYY-MM-DD or empty" },
            flight: { type: "string" },
            time: { type: "string", description: "Landing time (pickup) or hotel pickup time (drop-off), e.g. 5:15 PM" },
            place: { type: "string", description: "Hotel / address" },
            price: { type: "number", description: "MXN, 0 if not shown separately" },
          },
          required: ["kind", "date", "flight", "time", "place", "price"],
        },
      },
      cardFeeIncluded: { type: "boolean", description: "True if a 5% card / PayPal fee is charged" },
      totalMXN: { type: "number", description: "Total in MXN BEFORE the 5% card fee if shown (or computable), else 0" },
      subtotalUSD: { type: "number", description: "Price in US dollars BEFORE the card / processing fee, if shown, else 0" },
      totalUSD: { type: "number", description: "Total in US dollars the client paid INCLUDING any card / processing fee, if shown, else 0" },
      notes: { type: "string", description: "Only special requests not covered above (diet, baby seat, surprise…), one short line; empty if none. Never repeat names, hotel, folio, manager or status." },
    },
    required: ["customerName", "customerPhone", "customerEmail", "people", "packageName", "activities", "transfers", "cardFeeIncluded", "totalMXN", "subtotalUSD", "totalUSD", "notes"],
  },
};

export async function readInvoice(input: { file?: string; mediaType?: string; docId?: string; catalog?: string[] }): Promise<{ ok: true; fill: InvoiceFill } | { ok: false; error: string }> {
  if (!(await isAdminRequest())) return { ok: false, error: "Not signed in." };
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "The AI isn't connected here." };

  let source: Anthropic.ContentBlockParam;
  if (input.docId) {
    const doc = await getDocument(input.docId);
    if (!doc) return { ok: false, error: "Invoice not found." };
    source = { type: "text", text: `Invoice ${folioLabel(doc.folio)} made on our website (JSON):\n${JSON.stringify(doc.data)}` };
  } else if (input.file && input.mediaType === "application/pdf") {
    source = { type: "document", source: { type: "base64", media_type: "application/pdf", data: input.file } };
  } else if (input.file && /^image\/(jpeg|png|webp|gif)$/.test(input.mediaType ?? "")) {
    source = { type: "image", source: { type: "base64", media_type: input.mediaType as "image/png", data: input.file } };
  } else {
    return { ok: false, error: "Choose a PDF or a photo of the invoice." };
  }

  const catalog = (input.catalog ?? []).slice(0, 80).join("; ");
  try {
    const res = await new Anthropic().messages.create({
      model: "claude-opus-4-8",
      max_tokens: 2000,
      tools: [TOOL],
      tool_choice: { type: "tool", name: TOOL.name },
      messages: [{
        role: "user",
        content: [
          source,
          {
            type: "text",
            text:
              "This is a booking invoice / confirmation from Amanah Vacations (tours in the Riviera Maya, Mexico). " +
              "Read it and fill the booking. Copy only what the invoice says — never invent prices, dates or names; use empty / 0 when missing. " +
              "Prices in MXN. Dates as YYYY-MM-DD (the trip is in 2026 or 2027 if the year is missing). " +
              (catalog ? `When an activity is one of ours, use our exact name: ${catalog}.` : ""),
          },
        ],
      }],
    });
    const use = res.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (!use) return { ok: false, error: "The AI couldn't read this invoice." };
    return { ok: true, fill: use.input as InvoiceFill };
  } catch (e) {
    console.error("readInvoice:", e instanceof Error ? e.message : e);
    return { ok: false, error: "The AI couldn't read this invoice. Try again, or a clearer file." };
  }
}
