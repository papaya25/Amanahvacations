import Link from "next/link";
import { PageHead } from "./AdminUI";
import { bookYears, cancunToday, salesSummary, type SaleCategory } from "@/lib/accounting";
import { getAccounting } from "./accounting/data";
import {
  extractBookingEvents,
  getTransferEvents,
  flagEmoji,
  getAllOrders,
  getCustomers,
  getVisitStats,
} from "./dashboard-data";

export const dynamic = "force-dynamic";

const SECTIONS = [
  { href: "/admin/hero", title: "Hero & Home", desc: "Slideshow images, captions and homepage text." },
  { href: "/admin/packages", title: "Packages", desc: "Names, taglines, prices, what's included and photos." },
  { href: "/admin/tours", title: "Tours", desc: "Tour prices, durations, descriptions and images." },
  { href: "/admin/activities", title: "Activities", desc: "Destination photos and descriptions." },
  { href: "/admin/addons", title: "Add-ons", desc: "Extra experiences, prices, offers and units." },
  { href: "/admin/about", title: "About Page", desc: "Your story, values and closing section." },
  { href: "/admin/faq", title: "FAQ", desc: "Questions & answers on home, tours and packages." },
  { href: "/admin/promos", title: "Promo Codes", desc: "Discount codes shown at checkout." },
  { href: "/admin/currency", title: "Currency & Rates", desc: "Default currency and conversion rates." },
  { href: "/admin/transfers", title: "Airport Transfers", desc: "Transfer pricing, group rates and conditions." },
  { href: "/admin/costs", title: "Costs", desc: "Your cost per item — feeds the Profits section." },
  { href: "/admin/contact", title: "Contact & Social", desc: "Phone, WhatsApp, email, address and social links." },
  { href: "/admin/emails", title: "Emails", desc: "Automated email templates for bookings and quotes." },
  { href: "/admin/legal", title: "Legal Pages", desc: "Terms, Privacy Policy and Liability Waiver." },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-[16px] border border-sand bg-white p-5">
      <div className="text-[11px] font-semibold uppercase tracking-[1.5px] text-sage">{label}</div>
      <div className="mt-1.5 font-serif text-[26px] font-semibold leading-none text-ink">{value}</div>
      {sub && <div className="mt-1.5 whitespace-pre-line text-[12px] text-sage">{sub}</div>}
    </div>
  );
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; y?: string }>;
}) {
  const { m, y: yParam } = await searchParams;
  const [orders, customers, visits, acct] = await Promise.all([
    getAllOrders(),
    getCustomers(),
    getVisitStats(),
    getAccounting(),
  ]);

  // Counts come from the accounting book: website orders, orders you added,
  // TutCasa transfers and the services recorded by hand — everything.
  // One year at a time, like Accounting → Year summary (same numbers there).
  const years = bookYears(acct.rows, cancunToday());
  const period = yParam === "all" || years.includes(yParam ?? "") ? (yParam as string) : cancunToday().slice(0, 4);
  const rowsIn = period === "all" ? acct.rows : acct.rows.filter((r) => r.date.startsWith(period));
  const sold = salesSummary(rowsIn, cancunToday());
  const when = (c: SaleCategory) => `${sold[c].done} done · ${sold[c].upcoming} upcoming`;
  const LISTS: [SaleCategory, string][] = [["Tour", "Tours"], ["Park", "Parks"], ["Package", "Packages"], ["Transfer", "Airport transfers"], ["Stay", "Stays"], ["Activity", "Activities"], ["Other", "Other & concierge services"]];

  // Calendar month (defaults to the current month; ?m=YYYY-MM to navigate).
  const now = new Date();
  const [y, mo] = /^\d{4}-\d{2}$/.test(m ?? "")
    ? (m as string).split("-").map(Number)
    : [now.getFullYear(), now.getMonth() + 1];
  const monthKey = `${y}-${String(mo).padStart(2, "0")}`;
  const prev = mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`;
  const next = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
  const daysInMonth = new Date(y, mo, 0).getDate();
  const firstWeekday = (new Date(y, mo - 1, 1).getDay() + 6) % 7; // Monday-first

  // Orders + confirmed airport transfers share the calendar.
  const events = [...extractBookingEvents(orders), ...(await getTransferEvents())];
  const byDay = new Map<number, { orderId: string; label: string; href?: string }[]>();
  for (const e of events) {
    if (!e.date.startsWith(monthKey)) continue;
    const day = Number(e.date.slice(8));
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push({ orderId: e.orderId, label: e.label, href: e.href });
  }
  const todayKey = now.getFullYear() === y && now.getMonth() + 1 === mo ? now.getDate() : -1;

  return (
    <>
      <PageHead
        eyebrow="Overview"
        title="Your business at a glance"
        desc="Live numbers — bookings, clients and visitors update the moment they happen. Money lives in Accounting and Profits (password)."
      />

      {/* Stats */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="text-sage">Showing</span>
        {[...years, "all"].map((yy) => (
          <Link
            key={yy}
            href={`/admin?y=${yy}${m ? `&m=${m}` : ""}`}
            className={`rounded-full px-3 py-1 font-semibold ${yy === period ? "bg-forest text-white" : "border border-sand text-ink hover:border-forest"}`}
          >
            {yy === "all" ? "All years" : yy}
          </Link>
        ))}
        <span className="text-sage">— same counts as Accounting → Year summary</span>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tours" value={String(sold.Tour.bookings)} sub={when("Tour")} />
        <StatCard label="Parks" value={String(sold.Park.bookings)} sub={when("Park")} />
        <StatCard label="Packages" value={String(sold.Package.bookings)} sub={when("Package")} />
        <StatCard label="Airport transfers" value={String(sold.Transfer.bookings)} sub={when("Transfer")} />
        <StatCard label="Other & concierge services" value={String(sold.Other.bookings + sold.Activity.bookings + sold.Stay.bookings)} sub="private chef, birthdays, events, stays…" />
        <StatCard label="Bookings" value={String(sold.bookings)} sub={`${sold.done} done · ${sold.upcoming} upcoming\nrevenue & profit: Accounting (password)`} />
        <StatCard label="Clients / groups" value={String(sold.customers)} sub={`${customers.length} with a website account`} />
        <StatCard
          label="Visitors today"
          value={String(visits.today)}
          sub={`${visits.last7} this week · ${visits.total} total`}
        />
      </div>

      {/* Which tours / parks / packages */}
      <details className="group mt-4 rounded-[16px] border border-sand bg-white px-5 py-4">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-semibold uppercase tracking-[1.5px] text-sage hover:text-forest [&::-webkit-details-marker]:hidden">
          <span>What you sold — {period === "all" ? "all years" : period}</span>
          <span className="normal-case tracking-normal text-forest">
            <span className="group-open:hidden">Show which tours, parks &amp; packages ▸</span>
            <span className="hidden group-open:inline">Hide ▾</span>
          </span>
        </summary>
        <div className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {LISTS.filter(([c]) => sold[c].bookings > 0).map(([c, title]) => (
            <div key={c}>
              <div className="mb-1 font-serif text-[16px] font-semibold text-ink">{title}</div>
              <ul className="space-y-0.5 text-[13px]">
                {sold[c].items.map((i) => (
                  <li key={i.name} className="flex justify-between gap-3">
                    <span className="text-ink">{i.name}</span>
                    <span className="whitespace-nowrap text-sage">
                      <strong className="text-forest">{i.bookings}×</strong> · {i.people} {i.people === 1 ? "person" : "people"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>

      {/* Where visitors come from */}
      {visits.countries.length > 0 && (
        <div className="mt-4 rounded-[16px] border border-sand bg-white px-5 py-4">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[1.5px] text-sage">
            Visitors by country — last 30 days
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-ink">
            {visits.countries.map((c) => (
              <span key={c.code} className="inline-flex items-center gap-1.5">
                <span className="text-[17px]">{flagEmoji(c.code)}</span>
                <span className="font-semibold">{c.count.toLocaleString("en-US")}</span>
                <span className="text-sage">{c.code === "??" ? "unknown" : c.code}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Visitors sent by AI assistants (ChatGPT, Perplexity, Gemini…) — measures GEO */}
      <div className="mt-4 rounded-[16px] border border-sand bg-white px-5 py-4">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[1.5px] text-sage">
          Sent by AI assistants — last 30 days
        </div>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-[13.5px] text-ink">
          {visits.ai.length ? (
            visits.ai.map((a) => (
              <span key={a.name}>
                <span className="font-semibold">{a.count.toLocaleString("en-US")}</span> <span className="text-sage">{a.name}</span>
              </span>
            ))
          ) : (
            <span className="text-sage">None this month yet</span>
          )}
          <span className="text-[12px] text-sage">· {visits.aiTotal.toLocaleString("en-US")} since we started counting</span>
        </div>
      </div>

      {/* Calendar */}
      <div className="mt-6 rounded-[18px] border border-sand bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-[20px] font-semibold text-ink">
            Bookings calendar — {MONTHS[mo - 1]} {y}
          </h2>
          <div className="flex gap-2">
            <Link
              href={`/admin?m=${prev}${yParam ? `&y=${yParam}` : ""}`}
              className="rounded-full border border-sand px-3.5 py-1.5 text-[12.5px] font-medium text-sage transition hover:border-forest hover:text-forest"
            >
              ← {MONTHS[(mo + 10) % 12].slice(0, 3)}
            </Link>
            <Link
              href={`/admin?m=${next}${yParam ? `&y=${yParam}` : ""}`}
              className="rounded-full border border-sand px-3.5 py-1.5 text-[12.5px] font-medium text-sage transition hover:border-forest hover:text-forest"
            >
              {MONTHS[mo % 12].slice(0, 3)} →
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[10.5px] font-semibold uppercase tracking-wide text-sage">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="pb-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dayEvents = byDay.get(day) ?? [];
            return (
              <div
                key={day}
                className={`min-h-[64px] rounded-lg border p-1.5 text-left ${
                  day === todayKey ? "border-forest bg-forest/5" : "border-sand/70 bg-cream/40"
                }`}
              >
                <div className={`text-[11px] font-semibold ${day === todayKey ? "text-forest" : "text-sage"}`}>
                  {day}
                </div>
                {dayEvents.slice(0, 2).map((e, j) => (
                  <EventLink key={`${e.orderId}-${j}`} e={e} />
                ))}
                {dayEvents.length > 2 && (
                  <details className="mt-0.5">
                    <summary className="cursor-pointer text-[9.5px] text-sage hover:text-ink">+{dayEvents.length - 2} more</summary>
                    {dayEvents.slice(2).map((e, j) => (
                      <EventLink key={`${e.orderId}-more-${j}`} e={e} />
                    ))}
                  </details>
                )}
              </div>
            );
          })}
        </div>
        {events.length === 0 && (
          <p className="mt-3 text-[12.5px] text-sage">
            No dated bookings yet — when customers book tours or packages with dates, they appear
            here automatically.
          </p>
        )}
      </div>

      {/* Content sections */}
      <h2 className="mb-3 mt-8 font-serif text-[20px] font-semibold text-ink">Manage your site</h2>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group rounded-[16px] border border-sand bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-[0_14px_36px_rgba(28,43,30,0.10)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-[19px] font-semibold text-ink">{s.title}</h3>
              <span className="text-gold transition-transform group-hover:translate-x-1">→</span>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-[1.55] text-sage">{s.desc}</p>
          </Link>
        ))}
      </div>
    </>
  );
}

function EventLink({ e }: { e: { orderId: string; label: string; href?: string } }) {
  return (
    <Link
      href={e.href ?? "/admin/orders"}
      title={`${e.orderId} — ${e.label}`}
      className="mt-0.5 block truncate rounded bg-terracotta/15 px-1 py-0.5 text-[10px] font-medium leading-tight text-terracotta hover:bg-terracotta/25"
    >
      {e.label}
    </Link>
  );
}
