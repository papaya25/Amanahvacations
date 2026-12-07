import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { teamAlert } from "@/lib/email";

/* Inbound from TutCasa: every airport-transfer job (create AND update/resend)
   lands here — upsert by transferId, so a resend after "need details" replaces
   the fields and puts the job back in the queue as `requested`. TutCasa also
   emails each job as a fallback; this endpoint feeds the admin workflow.
   Auth: the shared partner key, same as the booking API. */

export const dynamic = "force-dynamic";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export async function POST(request: NextRequest) {
  const key = process.env.TUTCASA_PARTNER_KEY;
  if (!key || request.headers.get("x-partner-key") !== key) {
    return NextResponse.json(
      { error: "UNAUTHORIZED" },
      { status: 401, headers: { "cache-control": "no-store" } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON" },
      { status: 400, headers: { "cache-control": "no-store" } }
    );
  }

  const transferId = str(body.transferId);
  const ref = str(body.ref);
  const fullName = str(body.fullName);
  if (!transferId || !ref || !fullName) {
    return NextResponse.json(
      { ok: false, error: "MISSING_FIELDS" },
      { status: 400, headers: { "cache-control": "no-store" } }
    );
  }

  const supabase = createAdminClient();
  // A ride that already happened is in the books: a resend can update the
  // guest details but never reopen it or move its date.
  const { data: prev } = await supabase
    .from("tutcasa_transfers")
    .select("status, travel_date")
    .eq("transfer_id", transferId)
    .maybeSingle();
  const finished = prev?.status === "done";
  const { error } = await supabase.from("tutcasa_transfers").upsert(
    {
      transfer_id: transferId,
      ref,
      full_name: fullName,
      travel_date: finished ? prev.travel_date : str(body.travelDate),
      flight_number: str(body.flightNumber),
      passengers: Number(body.passengers) || (Number(body.adults) || 0) + (Number(body.kids) || 0) || null,
      adults: Number(body.adults) || null,
      kids: Number(body.kids) || null,
      kids_ages: str(body.kidsAges),
      baby_seat: body.babySeat === true,
      note: str(body.note),
      kind: body.kind === "dropoff" ? "dropoff" : "pickup",
      // when TutCasa answers our question, keep the reply front and centre
      last_answer: str(body.lastAnswer),
      guest_phone: str(body.guestPhone),
      whatsapp: str(body.whatsapp),
      address: str(body.address),
      home: str(body.home),
      check_in: str(body.checkIn),
      // A resend replaces the job and reopens it in the queue (unless it's done).
      status: finished ? "done" : str(body.status) ?? "requested",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "transfer_id" }
  );
  if (error) {
    console.error("tutcasa-transfers upsert:", error.message);
    return NextResponse.json(
      { ok: false, error: "STORE_FAILED" },
      { status: 500, headers: { "cache-control": "no-store" } }
    );
  }

  // Brand-new job (not a resend of one we already have) → tell the team.
  if (!prev) {
    const pax = Number(body.adults) || Number(body.passengers) || 0;
    await teamAlert(
      `🚐 New airport transfer from TutCasa — ${fullName}`,
      `${body.kind === "dropoff" ? "Drop-off (to the airport)" : "Pickup (from the airport)"} [${ref}]\n` +
        `Date: ${str(body.travelDate) ?? "—"} · Flight: ${str(body.flightNumber) ?? "—"}\n` +
        `Passengers: ${pax || "—"}${Number(body.kids) ? ` (+${Number(body.kids)} kids)` : ""}${body.babySeat === true ? " · BABY SEAT" : ""}\n` +
        `Place: ${str(body.home) ?? str(body.address) ?? "—"}\n\nIt is waiting for you to accept it.`,
      { label: "Open the transfer", url: `https://amanahvacations.com/admin/tutcasa-transfers?open=${encodeURIComponent(transferId)}` }
    );
  }

  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
