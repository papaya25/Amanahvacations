/* eslint-disable @next/next/no-img-element -- printed sheet: plain <img> keeps the PDF crisp */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isAdminRequest } from "@/lib/adminAuth.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancunToday } from "@/lib/accounting";
import type { TransferJob } from "../../admin/tutcasa-transfers/actions";
import PrintBar from "../[id]/PrintBar";

/* Airport transfers sheet for a driver / provider → "Save as PDF" and send it.
   ?id=<transfer>  one ride · ?provider=Name  that provider's upcoming rides ·
   nothing  every upcoming ride. Ride details only — no prices, except the
   amount the driver must collect from the guest (shown only when there is one). */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Airport transfers — Amanah Vacations", robots: { index: false, follow: false } };

const day = (d: string | null) =>
  d ? new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "Date to confirm";

const pax = (j: TransferJob) =>
  j.adults != null || j.kids != null
    ? `${j.adults ?? 0} adult${(j.adults ?? 0) !== 1 ? "s" : ""}${j.kids ? ` + ${j.kids} kid${j.kids !== 1 ? "s" : ""}${j.kids_ages ? ` (ages ${j.kids_ages})` : ""}` : ""}`
    : j.passengers ? `${j.passengers} passengers` : "—";

export default async function TransfersPrint({ searchParams }: { searchParams: Promise<{ id?: string; provider?: string }> }) {
  if (!(await isAdminRequest())) redirect("/admin-login");
  const { id, provider } = await searchParams;
  let q = createAdminClient().from("tutcasa_transfers").select("*").order("travel_date", { ascending: true, nullsFirst: false });
  q = id ? q.eq("transfer_id", id) : q.eq("status", "confirmed").gte("travel_date", cancunToday());
  if (provider) q = q.eq("provider", provider);
  const { data } = await q;
  const jobs = (data ?? []) as TransferJob[];
  if (id && !jobs.length) notFound();

  return (
    <div className="min-h-screen bg-[#e9e3da] pb-6 print:bg-transparent print:p-0">
      <PrintBar />
      <div className="mx-auto mt-6 w-[794px] bg-white px-12 py-10 text-ink shadow print:mt-0 print:shadow-none">
        <header className="mb-6 flex items-start justify-between border-b border-sand pb-5">
          <div className="flex items-center gap-4">
            <img src="/images/logo-invoice.png" alt="Amanah Vacations" className="h-16 w-auto" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[2px] text-gold">Amanah Vacations</div>
              <h1 className="font-serif text-[28px] font-semibold leading-tight">Airport transfer{jobs.length !== 1 ? "s" : ""}</h1>
            </div>
          </div>
          <div className="text-right text-[12px] leading-[1.7] text-sage">
            {provider && <div className="font-serif text-[20px] font-semibold text-ink">{provider}</div>}
            <div>{jobs.length} ride{jobs.length !== 1 ? "s" : ""}</div>
            <div>Issued {day(cancunToday())}</div>
          </div>
        </header>

        {jobs.length === 0 && <p className="text-[13px] text-sage">No upcoming accepted transfers.</p>}

        <div className="space-y-4">
          {jobs.map((j) => (
            <section key={j.transfer_id} className="break-inside-avoid rounded-lg border border-sand px-5 py-4 text-[12.5px]">
              <div className="mb-2 flex items-baseline justify-between border-b border-sand/70 pb-2">
                <div className="font-serif text-[18px] font-semibold">
                  {day(j.travel_date)} · {j.kind === "dropoff" ? "Drop-off — to the airport" : "Pickup — from the airport"}
                </div>
                <div className="text-[11px] font-bold tracking-wide text-forest">{j.ref}</div>
              </div>
              <dl className="grid grid-cols-[130px_1fr] gap-y-1">
                <dt className="text-sage">Guest</dt><dd className="font-semibold">{j.full_name}</dd>
                <dt className="text-sage">Guest phone</dt><dd>{j.guest_phone ?? j.whatsapp ?? "—"}</dd>
                <dt className="text-sage">Flight</dt><dd className="font-semibold">{j.flight_number ?? "—"}</dd>
                <dt className="text-sage">{j.kind === "dropoff" ? "Pickup time" : "Landing time"}</dt><dd className="font-semibold">{j.flight_time ?? "To confirm"}</dd>
                <dt className="text-sage">Passengers</dt><dd>{pax(j)}{j.baby_seat && <strong className="ml-2">· BABY SEAT</strong>}</dd>
                <dt className="text-sage">{j.kind === "dropoff" ? "Pick up at" : "Take to"}</dt><dd>{[...new Set([j.home, j.address].filter(Boolean))].join(" — ") || "—"}</dd>
                {!provider && <><dt className="text-sage">Provider</dt><dd>{j.provider ?? "—"}</dd></>}
                {Number(j.driver_collects) > 0 && (
                  <><dt className="font-bold text-terracotta">Collect from guest</dt><dd className="font-bold text-terracotta">${Number(j.driver_collects).toLocaleString("en-US")} MXN</dd></>
                )}
                {j.note && <><dt className="text-sage">Note</dt><dd>{j.note}</dd></>}
              </dl>
            </section>
          ))}
        </div>

        <footer className="mt-8 border-t border-sand pt-3 text-center text-[10.5px] text-sage">
          Amanah Vacations · Playa del Carmen, Quintana Roo, Mexico · booking@amanahvacations.com · WhatsApp +52 990 351 6948
        </footer>
      </div>
    </div>
  );
}
