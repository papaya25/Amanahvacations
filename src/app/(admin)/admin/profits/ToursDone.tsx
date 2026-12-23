import { fmtMXN } from "../dashboard-data";
import { rowMath, type AcctRow, type Tax } from "@/lib/accounting";

/* Profits → "Tours we did": one line per tour booking with its profit and margin.
   Grouped like salesSummary (same client, day and service = one booking, even
   when the cost is split between partners). Profit = after card fees and
   commission, from the numbers saved on each booking. Margin = profit ÷
   provider price (Maher's rule), not ÷ our price. */

type Booking = { date: string; name: string; tour: string; people: number; charged: number; cost: number; profit: number };

const margin = (profit: number, cost: number) => (cost > 0 ? `${Math.round((profit / cost) * 100)}%` : "cost?");
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function ToursDone({ rows, taxRate, today }: { rows: AcctRow[]; taxRate: Tax; today: string }) {
  const groups = new Map<string, AcctRow[]>();
  for (const r of rows) {
    if (r.service !== "Tour") continue;
    const k = `${r.groupKey}|${r.date}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const all: Booking[] = [...groups.values()].map((g) => {
    const main = [...g].sort((a, b) => b.charged - a.charged)[0];
    return {
      date: main.date,
      name: main.name,
      tour: (main.description || "Tour").split(" — ")[0].trim(),
      people: Math.max(...g.map((r) => r.people || 0)),
      charged: g.reduce((s, r) => s + r.charged, 0),
      cost: g.reduce((s, r) => s + r.cost, 0),
      profit: g.reduce((s, r) => s + rowMath(r, taxRate).net, 0),
    };
  });
  const done = all.filter((b) => b.date <= today).sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = all.length - done.length;
  const t = done.reduce((s, b) => ({ charged: s.charged + b.charged, cost: s.cost + b.cost, profit: s.profit + b.profit }), { charged: 0, cost: 0, profit: 0 });

  const th = "px-4 py-2.5 font-semibold";
  const td = "px-4 py-2.5";
  const neg = (n: number) => (n < 0 ? "text-terracotta" : "text-forest");

  return (
    <div className="overflow-hidden rounded-[18px] border border-sand bg-white">
      <div className="border-b border-sand bg-cream/50 px-5 py-3">
        <div className="font-serif text-[17px] font-semibold text-ink">Tours we did — {done.length}</div>
        <p className="text-[12px] text-sage">
          Profit is after card fees and commissions. Margin = profit ÷ provider price.
          {upcoming > 0 && ` ${upcoming} upcoming tour${upcoming !== 1 ? "s" : ""} not counted yet.`}
        </p>
      </div>
      {done.length === 0 ? (
        <p className="px-5 py-4 text-[13px] text-sage">No tours done in this period.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[1.2px] text-sage">
                <th className={th}>Date</th>
                <th className={th}>Client</th>
                <th className={th}>Tour</th>
                <th className={`${th} text-right`}>People</th>
                <th className={`${th} text-right`}>We charged</th>
                <th className={`${th} text-right`}>Provider</th>
                <th className={`${th} text-right`}>Profit</th>
                <th className={`${th} text-right`}>Margin</th>
              </tr>
            </thead>
            <tbody>
              {done.map((b, i) => (
                <tr key={i} className="border-t border-sand/60">
                  <td className={`${td} whitespace-nowrap text-sage`}>{day(b.date)}</td>
                  <td className={`${td} font-medium text-ink`}>{b.name}</td>
                  <td className={`${td} text-ink`}>{b.tour}</td>
                  <td className={`${td} text-right text-ink`}>{b.people || "—"}</td>
                  <td className={`${td} text-right text-ink`}>{fmtMXN(b.charged)}</td>
                  <td className={`${td} text-right text-ink`}>{fmtMXN(b.cost)}</td>
                  <td className={`${td} text-right font-semibold ${neg(b.profit)}`}>{fmtMXN(b.profit)}</td>
                  <td className={`${td} text-right font-semibold ${neg(b.profit)}`}>{margin(b.profit, b.cost)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-sand bg-cream/40 font-semibold">
                <td className={td} colSpan={4}>Total</td>
                <td className={`${td} text-right`}>{fmtMXN(t.charged)}</td>
                <td className={`${td} text-right`}>{fmtMXN(t.cost)}</td>
                <td className={`${td} text-right ${neg(t.profit)}`}>{fmtMXN(t.profit)}</td>
                <td className={`${td} text-right ${neg(t.profit)}`}>{margin(t.profit, t.cost)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
