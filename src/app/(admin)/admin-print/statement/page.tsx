/* eslint-disable @next/next/no-img-element -- printed sheet: plain <img> keeps the PDF crisp */
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isAdminRequest } from "@/lib/adminAuth.server";
import { PROFITS_COOKIE, verifyProfitsToken } from "@/lib/adminAuth";
import { buildBalances, cancunToday, forPartner, matchPartner, periodStatement, whoPays } from "@/lib/accounting";
import { getAccounting } from "../../admin/accounting/data";
import PrintBar from "../[id]/PrintBar";

/* A partner's statement of account alone on the page → "Save as PDF" and send
   it (WhatsApp / email). ?partner=TutCasa&period=open | 2026 | 2026-11.
   Outside /admin so the menu isn't printed; admin login + Profits checked here. */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Statement of account — Amanah Vacations", robots: { index: false, follow: false } };

const mx = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const monthName = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
const KIND = { theyOwe: "Service", theirCost: "Service cost", commission: "Commission", payment: "Payment", adjustment: "Adjustment" } as const;

export default async function StatementPrint({ searchParams }: { searchParams: Promise<{ partner?: string; period?: string }> }) {
  if (!(await isAdminRequest())) redirect("/admin-login");
  if (!(await verifyProfitsToken((await cookies()).get(PROFITS_COOKIE)?.value))) redirect("/admin/accounting");
  const { partner = "", period = "open" } = await searchParams;
  const data = await getAccounting();
  const today = cancunToday();
  const b = buildBalances(data.rows, data.book.payments, data.partners, today, data.book.closes).find(
    (x) => x.name === (matchPartner(partner, data.partners)?.name ?? partner)
  );
  if (!b) notFound();
  const st = periodStatement(b, period);
  const name = b.name;
  const label =
    period === "open" ? (b.agreed ? `Since ${monthName(b.agreed.month)} (agreed)` : "Whole account") : period.length === 4 ? `Year ${period}` : monthName(period);
  const showUpcoming = period === "open" || period === today.slice(0, 7) || period === today.slice(0, 4);
  const up = showUpcoming ? b.upcoming : [];
  const upTotal = up.reduce((s, l) => s + l.amount, 0);
  let run = st.broughtForward;

  return (
    <div className="min-h-screen bg-[#e9e3da] pb-6 print:bg-transparent print:p-0">
      <PrintBar />
      <div className="mx-auto mt-6 w-[794px] bg-white px-12 py-10 text-ink shadow print:mt-0 print:shadow-none">
        <header className="mb-6 flex items-start justify-between border-b border-sand pb-5">
          <div className="flex items-center gap-4">
            <img src="/images/logo-invoice.png" alt="Amanah Vacations" className="h-16 w-auto" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[2px] text-gold">Amanah Vacations</div>
              <h1 className="font-serif text-[28px] font-semibold leading-tight">Statement of account</h1>
            </div>
          </div>
          <div className="text-right text-[12px] leading-[1.7] text-sage">
            <div className="font-serif text-[20px] font-semibold text-ink">{name}</div>
            <div>{label}</div>
            <div>Issued {day(today)}</div>
          </div>
        </header>

        <p className="mb-4 text-[11.5px] text-sage">
          Amounts in MXN. <strong className="text-forest">+</strong> = {name} owes Amanah · <strong className="text-terracotta">−</strong> = Amanah owes {name}.
        </p>

        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="border-b-2 border-ink text-left text-[9.5px] uppercase tracking-[1px] text-sage">
              <th className="py-1.5 pr-2">Date</th>
              <th className="py-1.5 pr-2">Type</th>
              <th className="py-1.5 pr-2">Details</th>
              <th className="py-1.5 pr-2 text-right">Amount</th>
              <th className="py-1.5 text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-sand/70 text-sage">
              <td className="py-1.5" colSpan={3}>
                {period === "open" ? (b.agreed ? `Agreed balance at the end of ${monthName(b.agreed.month)}` : "Opening balance") : "Balance brought forward"}
              </td>
              <td />
              <td className="py-1.5 text-right tabular-nums">{mx(st.broughtForward)}</td>
            </tr>
            {st.lines.map((l, i) => {
              run += l.amount;
              return (
                <tr key={i} className="border-b border-sand/70 align-top">
                  <td className="whitespace-nowrap py-1.5 pr-2">{day(l.date)}</td>
                  <td className="whitespace-nowrap py-1.5 pr-2">{KIND[l.section]}</td>
                  <td className="py-1.5 pr-2">{forPartner(l.label, name)}</td>
                  <td className={`whitespace-nowrap py-1.5 pr-2 text-right tabular-nums ${l.amount < 0 ? "text-terracotta" : "text-forest"}`}>
                    {l.amount > 0 ? "+" : "−"}{mx(Math.abs(l.amount))}
                  </td>
                  <td className="whitespace-nowrap py-1.5 text-right tabular-nums">{mx(run)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {up.length > 0 && (
          <>
            <h2 className="mb-1 mt-6 font-serif text-[17px] font-semibold">Booked, not done yet</h2>
            <table className="w-full border-collapse text-[11.5px]">
              <tbody>
                {up.map((l, i) => (
                  <tr key={i} className="border-b border-sand/70 align-top">
                    <td className="w-[90px] whitespace-nowrap py-1.5 pr-2">{day(l.date)}</td>
                    <td className="py-1.5 pr-2">{forPartner(l.label, name)}</td>
                    <td className="whitespace-nowrap py-1.5 text-right tabular-nums">{l.amount > 0 ? "+" : "−"}{mx(Math.abs(l.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <div className="mt-6 rounded-lg border border-sand bg-cream/60 px-5 py-4 text-[13px]">
          <div className="flex justify-between">
            <span>{up.length ? "To settle everything done until today" : "Balance"}</span>
            <strong>{whoPays(st.carried, name)}</strong>
          </div>
          {up.length > 0 && (
            <div className="mt-1.5 flex justify-between">
              <span>To settle including the booked services above</span>
              <strong>{whoPays(st.carried + upTotal, name)}</strong>
            </div>
          )}
        </div>

        <footer className="mt-8 border-t border-sand pt-3 text-center text-[10.5px] text-sage">
          Amanah Vacations · Playa del Carmen, Quintana Roo, Mexico · booking@amanahvacations.com · WhatsApp +52 990 351 6948
        </footer>
      </div>
    </div>
  );
}
