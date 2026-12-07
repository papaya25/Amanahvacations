import "server-only";

/* "What we have tomorrow" — one email to the team (Maher + Moussa + booking@)
   the day before: airport transfers (TutCasa + manual) and every dated
   tour / park / package / activity from Orders & Bookings (website, TutCasa
   tours, manual). Sent by the daily cron; a marker in site_content makes it
   go out at most once per day, however often the route is hit. */

import { createAdminClient } from "@/lib/supabase/admin";
import { FROM_BOOKING, NOTIFY_BOOKING, TEAM_ALERTS, renderBrandedEmail, sendEmail } from "@/lib/email";
import { extractBookingEvents, getAllOrders } from "@/app/(admin)/admin/dashboard-data";

const SITE = "https://amanahvacations.com";
const MARKER = "tomorrow_digest";

export async function sendTomorrowDigest(): Promise<void> {
  try {
    const supabase = createAdminClient();
    // Cancún is UTC-5 year-round (no DST in Quintana Roo).
    const tomorrow = new Date(Date.now() - 5 * 3600e3 + 24 * 3600e3).toISOString().slice(0, 10);

    const { data: mark } = await supabase.from("site_content").select("data").eq("key", MARKER).maybeSingle();
    if ((mark?.data as { date?: string } | null)?.date === tomorrow) return;

    const [{ data: transfers }, orders] = await Promise.all([
      supabase
        .from("tutcasa_transfers")
        .select("transfer_id, ref, full_name, flight_number, passengers, adults, kids, kids_ages, baby_seat, guest_phone, home, note, kind, provider, status")
        .in("status", ["requested", "need_details", "confirmed"])
        .eq("travel_date", tomorrow),
      getAllOrders(),
    ]);
    // Abandoned online checkouts ("Pending payment") and cancellations are not real bookings.
    const live = orders.filter((o) => o.status !== "Cancelled" && o.status !== "Pending payment");
    const events = extractBookingEvents(live).filter((e) => e.date === tomorrow);
    const t = transfers ?? [];
    if (!t.length && !events.length) return;

    const transferLines = t.map((x) => {
      const dir = x.kind === "dropoff" ? "Drop-off (to airport)" : "Pickup (from airport)";
      const pax = x.adults != null ? `${x.adults} adults${x.kids ? ` + ${x.kids} kids (ages: ${x.kids_ages ?? "?"})` : ""}` : `${x.passengers ?? "?"} pax`;
      const wa = x.guest_phone
        ? `https://wa.me/${x.guest_phone.replace(/\D/g, "")}?text=${encodeURIComponent(
            `Hello ${x.full_name.split(" ")[0]}! This is Amanah Vacations with a reminder about your airport transfer tomorrow (${tomorrow}${x.flight_number ? `, flight ${x.flight_number}` : ""}). Your private driver will be ready for you. See you soon! 🚐`
          )}`
        : null;
      return (
        `• ${x.full_name} — ${dir} [${x.ref}]${x.status !== "confirmed" ? "  ⚠ NOT ACCEPTED YET" : ""}\n` +
        `  Flight: ${x.flight_number ?? "—"} · ${pax}${x.baby_seat ? " · BABY SEAT" : ""}\n` +
        `  Provider: ${x.provider ?? "⚠ NOT ASSIGNED"}\n` +
        `  Place: ${x.home ?? "—"}${x.note ? `\n  Note: ${x.note}` : ""}\n` +
        (wa ? `  WhatsApp the guest: ${wa}` : `  (no guest phone on file)`) +
        `\n  Open: ${SITE}/admin/tutcasa-transfers?open=${encodeURIComponent(x.transfer_id)}`
      );
    });

    const bookingLines = events.map((e) => {
      const o = live.find((x) => x.id === e.orderId)!;
      const item = o.items.find((it) => it.title === e.label);
      return (
        `• ${e.label} — ${o.customer_name} [${o.id}]${o.status === "Pending confirmation" ? "  ⚠ NOT CONFIRMED YET" : ""}\n` +
        (() => {
          const info = [item?.people && `${item.people} people`, o.customer_whatsapp ? `WhatsApp ${o.customer_whatsapp}` : o.customer_email].filter(Boolean).join(" · ");
          return info ? `  ${info}\n` : "";
        })() +
        `  Open: ${SITE}/admin/orders?open=${encodeURIComponent(o.id)}`
      );
    });

    const count = t.length + events.length;
    const body =
      `Tomorrow (${tomorrow}) you have ${count} booking${count > 1 ? "s" : ""}:\n\n` +
      (t.length ? `AIRPORT TRANSFERS (${t.length})\n\n${transferLines.join("\n\n")}\n\n` : "") +
      (events.length ? `TOURS, PARKS & PACKAGES (${events.length})\n\n${bookingLines.join("\n\n")}\n\n` : "") +
      `Calendar: ${SITE}/admin`;

    const res = await sendEmail({
      to: [NOTIFY_BOOKING, ...TEAM_ALERTS],
      subject: `📅 Tomorrow ${tomorrow}: ${[t.length && `${t.length} transfer${t.length > 1 ? "s" : ""}`, events.length && `${events.length} tour/park/package`].filter(Boolean).join(" + ")}`,
      text: body,
      html: renderBrandedEmail({ heading: `What we have tomorrow — ${tomorrow}`, bodyText: body }),
      from: FROM_BOOKING,
    });
    if (res.ok) await supabase.from("site_content").upsert({ key: MARKER, data: { date: tomorrow } }, { onConflict: "key" });
  } catch (e) {
    console.error("sendTomorrowDigest:", e instanceof Error ? e.message : e);
  }
}
