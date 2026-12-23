import { fmtMXN } from "../dashboard-data";
import { rowMath, SALE_CATEGORIES, type AcctRow, type SaleCategory, type Tax } from "@/lib/accounting";

/* Profits → "Profit per booking": every service we did (packages, tours, parks,
   transfers, stays…) with its profit and margin, one section per type.
   Grouped like salesSummary (same client, day and service = one booking, even
   when the cost is split between partners; money-less corrections skipped).
   Profit = after card fees and commission, from the numbers saved on each
   booking. Margin = profit ÷ provider price (Maher's rule), not ÷ our price. */

type Booking = { date: string; name: string; what: string; people: number; charged: number; cost: number; profit: number };

const TITLES: Record<SaleCategory, string> = {
  Package: "Packages", Tour: "Tours", Park: "Parks", Transfer: "Airport transfers", Stay: "Stays", Activity: "Activities", Other: "Other & concierge services",
};
const isTransfer = (s: string) => s === "Airport pickup" || s === "Airport drop-off" || s === "Airport transfer";
const margin = (profit: number, cost: number) => (cost > 0 ? `${Math.round((profit / cost) * 100)}%` : "no cost");
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const sum = (bs: Booking[]) => bs.reduce((s, b) => ({ charged: s.charged + b.charged, cost: s.cost + b.cost, profit: s.profit + b.profit }), { charged: 0, cost: 0, profit: 0 });

export default function BookingsProfit({ rows, taxRate, today }: { rows: AcctRow[]; taxRate: Tax; today: string }) {
  const groups = new Map<string, AcctRow[]>();
  for (const r of rows) {
    if (!r.charged && r.service === "Other") continue; // corrections, not sales
    const k = `${r.groupKey}|${r.date}|${r.service}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const byCat = new Map<SaleCategory, Booking[]>();
  let upcoming = 0;
  for (const g of groups.values()) {
    const main = [...g].sort((a, b) => b.charged - a.charged)[0];
    if (main.date > today) { upcoming++; continue; }
    const cat: SaleCategory = isTransfer(main.service) ? "Transfer" : main.service as SaleCategory;
    byCat.set(cat, [...(byCat.get(cat) ?? []), {
      date: main.date,
      name: main.name,
      what: isTransfer(main.service) ? main.service : (main.description || main.service).split(" — ")[0].trim(),
      people: Math.max(...g.map((r) => r.people || 0)),
      charged: g.reduce((s, r) => s + r.charged, 0),
      cost: g.reduce((s, r) => s + r.cost, 0),
      profit: g.reduce((s, r) => s + rowMath(r, taxRate).net, 0),
    }]);
  }
  const cats = SALE_CATEGORIES.filter((c) => byCat.get(c)?.length);
  const all = sum(cats.flatMap((c) => byCat.get(c)!));
  const count = cats.reduce((s, c) => s + byCat.get(c)!.length, 0);

  const th = "px-4 py-2.5 font-semibold";
  const td = "px-4 py-2.5";
  const neg = (n: number) => (n < 0 ? "text-terracotta" : "text-forest");

  return (
    <div className="space-y-6">
      <div className="rounded-[16px] border border-sand bg-white p-5 text-[13px]">
        <div className="font-serif text-[20px] font-semibold text-ink">
          {count} booking{count !== 1 ? "s" : ""} done · profit <span className={neg(all.profit)}>{fmtMXN(all.profit)}</span> · margin {margin(all.profit, all.cost)}
        </div>
        <p className="mt-1 text-sage">
          Profit is after the provider, card fees and commissions. Margin = profit ÷ provider price.
          {upcoming > 0 && ` ${upcoming} upcoming booking${upcoming !== 1 ? "s" : ""} not counted yet.`}
        </p>
      </div>
      {cats.length === 0 && <p className="text-[13px] text-sage">No bookings done in this period.</p>}
      {cats.map((c) => {
        const list = byCat.get(c)!.sort((a, b) => b.date.localeCompare(a.date));
        const t = sum(list);
        return (
          <div key={c} className="overflow-hidden rounded-[18px] border border-sand bg-white">
            <div className="border-b border-sand bg-cream/50 px-5 py-3 font-serif text-[17px] font-semibold text-ink">
              {TITLES[c]} — {list.length}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-[1.2px] text-sage">
                    <th className={th}>Date</th>
                    <th className={th}>Client</th>
                    <th className={th}>What</th>
                    <th className={`${th} text-right`}>People</th>
                    <th className={`${th} text-right`}>We charged</th>
                    <th className={`${th} text-right`}>Provider</th>
                    <th className={`${th} text-right`}>Profit</th>
                    <th className={`${th} text-right`}>Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((b, i) => (
                    <tr key={i} className="border-t border-sand/60">
                      <td className={`${td} whitespace-nowrap text-sage`}>{day(b.date)}</td>
                      <td className={`${td} font-medium text-ink`}>{b.name || "—"}</td>
                      <td className={`${td} text-ink`}>{b.what}</td>
                      <td className={`${td} text-right text-ink`}>{b.people || "—"}</td>
                      <td className={`${td} text-right text-ink`}>{fmtMXN(b.charged)}</td>
                      <td className={`${td} text-right text-ink`}>{fmtMXN(b.cost)}</td>
                      <td className={`${td} text-right font-semibold ${neg(b.profit)}`}>{fmtMXN(b.profit)}</td>
                      <td className={`${td} text-right font-semibold ${neg(b.profit)}`}>{margin(b.profit, b.cost)}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-sand bg-cream/40 font-semibold">
                    <td className={td} colSpan={4}>Total {TITLES[c].toLowerCase()}</td>
                    <td className={`${td} text-right`}>{fmtMXN(t.charged)}</td>
                    <td className={`${td} text-right`}>{fmtMXN(t.cost)}</td>
                    <td className={`${td} text-right ${neg(t.profit)}`}>{fmtMXN(t.profit)}</td>
                    <td className={`${td} text-right ${neg(t.profit)}`}>{margin(t.profit, t.cost)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
