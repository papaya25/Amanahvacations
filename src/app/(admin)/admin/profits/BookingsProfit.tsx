import Link from "next/link";
import { fmtMXN, type OrderRow } from "../dashboard-data";
import { rowMath, SALE_CATEGORIES, type AcctRow, type SaleCategory, type Tax } from "@/lib/accounting";

/* Profits → "Profit per booking": every service we did, one sub-tab per type
   (?k=Tour …), "All" = totals per type. Grouped like salesSummary (same client,
   day and service = one booking, even when the cost is split between partners;
   money-less corrections skipped). Profit = charged − provider − commission −
   card fees, from the numbers saved on each booking. Margin = profit ÷
   provider price (Maher's rule), not ÷ our price. */

type Money = { charged: number; cost: number; commission: number; fee: number; profit: number };
type Booking = Money & { date: string; name: string; what: string; people: number; orderIds: string[] };
/** One line of a package's breakdown. cost null = not known per activity. */
type Line = { date: string; title: string; provider: string; price: number; cost: number | null };

/* A package, activity by activity: each line's price, cost, profit and margin,
   then the money lines (exchange-rate gain, card fee charged) and what came off
   the whole booking (Stripe fee, commission) — adding up to the booking's profit. */
function packageLines(b: Booking, orders: Map<string, OrderRow>): { lines: Line[]; extra: Line[] } {
  const items = b.orderIds.flatMap((id) => orders.get(id)?.items ?? []).filter((it) => it.kind !== "stay");
  const isFee = (t: string) => t.startsWith("Card payment fee");
  const services = items.filter((it) => !isFee(it.title) && !it.meta?.fx);
  const lines: Line[] = services.map((it) => ({
    date: it.meta?.date || it.meta?.checkin || "",
    title: it.title,
    provider: it.meta?.performed_by ?? "",
    price: Number(it.total) || 0,
    cost: it.meta?.manual_cost != null ? Number(it.meta.manual_cost) || 0 : null,
  }));
  if (lines.length === 1 && lines[0].cost === null) lines[0].cost = b.cost;
  const extra: Line[] = [];
  const known = lines.reduce((t, l) => t + (l.cost ?? 0), 0);
  if (Math.abs(b.cost - known) >= 1) extra.push({ date: "", title: "Other costs (whole package)", provider: "", price: 0, cost: b.cost - known });
  const fx = items.filter((it) => it.meta?.fx).reduce((t, it) => t + (Number(it.total) || 0), 0);
  if (fx) extra.push({ date: "", title: fx > 0 ? "Exchange-rate gain" : "Exchange-rate loss", provider: "", price: fx, cost: 0 });
  const base = lines.reduce((t, l) => t + l.price, 0) + fx;
  const fee = items.filter((it) => isFee(it.title)).reduce((t, it) => t + (Number(it.total) || 0), 0);
  // Card fee is ours only when we charged it (Stripe); on a provider's terminal it isn't in "we charged".
  const feeOurs = fee > 0 && Math.abs(b.charged - base - fee) < Math.abs(b.charged - base);
  if (feeOurs) extra.push({ date: "", title: "Card fee charged (5%)", provider: "", price: fee, cost: 0 });
  const diff = b.charged - base - (feeOurs ? fee : 0);
  // Website Stripe orders: Stripe's exchange rate gave more (or fewer) pesos than the prices.
  if (Math.abs(diff) >= 1) extra.push({ date: "", title: diff > 0 ? "Exchange-rate gain (Stripe)" : "Exchange-rate loss (Stripe)", provider: "", price: diff, cost: 0 });
  if (b.fee) extra.push({ date: "", title: "Fees (card, Stripe, Wise, bank)", provider: "", price: -b.fee, cost: 0 });
  if (b.commission) extra.push({ date: "", title: "Commission", provider: "", price: -b.commission, cost: 0 });
  return { lines, extra };
}

const TITLES: Record<SaleCategory, string> = {
  Package: "Packages", Tour: "Tours", Park: "Parks", Transfer: "Airport transfers", Stay: "Stays", Activity: "Activities", Other: "Other services",
};
const isTransfer = (s: string) => s === "Airport pickup" || s === "Airport drop-off" || s === "Airport transfer";
const margin = (profit: number, cost: number) => (cost > 0 ? `${Math.round((profit / cost) * 100)}%` : "no cost");
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const ZERO: Money = { charged: 0, cost: 0, commission: 0, fee: 0, profit: 0 };
const sum = (bs: Money[]): Money =>
  bs.reduce((s, b) => ({ charged: s.charged + b.charged, cost: s.cost + b.cost, commission: s.commission + b.commission, fee: s.fee + b.fee, profit: s.profit + b.profit }), ZERO);

const th = "px-4 py-2.5 font-semibold";
const td = "px-4 py-2.5";
const neg = (n: number) => (n < 0 ? "text-terracotta" : "text-forest");
const minus = (n: number) => (n ? `−${fmtMXN(n)}` : "—");
const signed = (n: number) => (n < 0 ? `−${fmtMXN(-n)}` : fmtMXN(n));

export default function BookingsProfit({ rows, orders, taxRate, today, period, kind }: { rows: AcctRow[]; orders: OrderRow[]; taxRate: Tax; today: string; period: string; kind?: string }) {
  const orderById = new Map(orders.map((o) => [o.id, o]));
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
    const cat: SaleCategory = isTransfer(main.service) ? "Transfer" : (main.service as SaleCategory);
    byCat.set(cat, [...(byCat.get(cat) ?? []), {
      date: main.date,
      name: main.name,
      what: isTransfer(main.service) ? main.service : (main.description || main.service).split(" — ")[0].trim(),
      people: Math.max(...g.map((r) => r.people || 0)),
      orderIds: [...new Set(g.filter((r) => r.key.startsWith("o:")).map((r) => r.key.slice(2).split("#")[0]))],
      charged: g.reduce((s, r) => s + r.charged, 0),
      cost: g.reduce((s, r) => s + r.cost, 0),
      commission: g.reduce((s, r) => s + r.commission, 0),
      fee: g.reduce((s, r) => s + r.fee, 0),
      profit: g.reduce((s, r) => s + rowMath(r, taxRate).net, 0),
    }]);
  }
  const cats = SALE_CATEGORIES.filter((c) => byCat.get(c)?.length);
  const current = cats.find((c) => c === kind) ?? "All";
  const count = cats.reduce((s, c) => s + byCat.get(c)!.length, 0);

  const pill = (id: string, label: string) => (
    <Link
      key={id}
      href={`/admin/profits?tab=tours&y=${period}${id === "All" ? "" : `&k=${id}`}`}
      className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition ${current === id ? "bg-forest text-white" : "border border-sand bg-white text-ink hover:border-forest"}`}
    >
      {label}
    </Link>
  );

  const head = (first: string) => (
    <tr className="text-left text-[11px] uppercase tracking-[1.2px] text-sage">
      {first === "Date" ? <><th className={th}>Date</th><th className={th}>Client</th><th className={th}>What</th><th className={`${th} text-right`}>People</th></> : <><th className={th} colSpan={4}>Service</th></>}
      <th className={`${th} text-right`}>We charged</th>
      <th className={`${th} text-right`}>Provider</th>
      <th className={`${th} text-right`}>Commission</th>
      <th className={`${th} text-right`}>Card fees</th>
      <th className={`${th} text-right`}>Profit</th>
      <th className={`${th} text-right`}>Margin</th>
    </tr>
  );
  const money = (m: Money, bold = false) => (
    <>
      <td className={`${td} text-right text-ink`}>{fmtMXN(m.charged)}</td>
      <td className={`${td} text-right text-ink`}>{minus(m.cost)}</td>
      <td className={`${td} text-right text-ink`}>{minus(m.commission)}</td>
      <td className={`${td} text-right text-ink`}>{minus(m.fee)}</td>
      <td className={`${td} text-right ${bold ? "" : "font-semibold"} ${neg(m.profit)}`}>{fmtMXN(m.profit)}</td>
      <td className={`${td} text-right ${bold ? "" : "font-semibold"} ${neg(m.profit)}`}>{margin(m.profit, m.cost)}</td>
    </>
  );

  const list = current === "All" ? [] : byCat.get(current)!.sort((a, b) => b.date.localeCompare(a.date));
  const all = sum(cats.flatMap((c) => byCat.get(c)!));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {pill("All", `All · ${count}`)}
        {cats.map((c) => pill(c, `${TITLES[c]} · ${byCat.get(c)!.length}`))}
      </div>
      <p className="text-[12.5px] text-sage">
        Profit = what we charged − provider − commission − card fees. Margin = profit ÷ provider price. Only bookings already done.
        {upcoming > 0 && ` ${upcoming} upcoming booking${upcoming !== 1 ? "s" : ""} not counted yet.`}
      </p>

      {cats.length === 0 ? (
        <p className="text-[13px] text-sage">No bookings done in this period.</p>
      ) : (
        <div className="overflow-hidden rounded-[18px] border border-sand bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>{head(current === "All" ? "Service" : "Date")}</thead>
              <tbody>
                {current === "All"
                  ? cats.map((c) => (
                      <tr key={c} className="border-t border-sand/60">
                        <td className={`${td} font-medium text-ink`} colSpan={4}>{TITLES[c]} <span className="text-sage">· {byCat.get(c)!.length}</span></td>
                        {money(sum(byCat.get(c)!))}
                      </tr>
                    ))
                  : list.map((b, i) => {
                      const open = current === "Package" && b.orderIds.length > 0;
                      const id = `pkg-${i}`;
                      return [
                        <tr key={i} className="border-t border-sand/60">
                          <td className={`${td} whitespace-nowrap text-sage`}>{day(b.date)}</td>
                          <td className={`${td} font-medium text-ink`}>{b.name || "—"}</td>
                          <td className={`${td} text-ink`}>
                            {open ? <a href={`#${id}`} className="font-medium text-forest underline-offset-2 hover:underline">{b.what} ▾</a> : b.what}
                          </td>
                          <td className={`${td} text-right text-ink`}>{b.people || "—"}</td>
                          {money(b)}
                        </tr>,
                        open && <PackageDetail key={id} id={id} b={b} orders={orderById} />,
                      ];
                    })}
                <tr className="border-t-2 border-sand bg-cream/40 font-semibold">
                  <td className={td} colSpan={4}>Total{current === "All" ? "" : ` ${TITLES[current].toLowerCase()}`}</td>
                  {money(current === "All" ? all : sum(list), true)}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/** Opens under its package row when clicked (#pkg-n): no script needed. */
function PackageDetail({ id, b, orders }: { id: string; b: Booking; orders: Map<string, OrderRow> }) {
  const { lines, extra } = packageLines(b, orders);
  const row = (l: Line, k: number, money = false) => {
    const profit = l.cost === null ? null : l.price - l.cost;
    return (
      <tr key={k} className="border-t border-sand/50">
        <td className="px-3 py-1.5 whitespace-nowrap text-sage">{l.date ? day(l.date) : ""}</td>
        <td className={`px-3 py-1.5 ${money ? "text-sage" : "text-ink"}`}>{l.title}</td>
        <td className="px-3 py-1.5 text-sage">{l.provider}</td>
        <td className={`px-3 py-1.5 text-right ${l.price < 0 ? "text-terracotta" : "text-ink"}`}>{l.price ? signed(l.price) : "—"}</td>
        <td className="px-3 py-1.5 text-right text-ink">{l.cost === null ? "?" : minus(l.cost)}</td>
        <td className={`px-3 py-1.5 text-right font-semibold ${profit === null ? "text-sage" : neg(profit)}`}>{profit === null ? "?" : signed(profit)}</td>
        <td className="px-3 py-1.5 text-right text-sage">{!money && l.cost !== null && profit !== null ? margin(profit, l.cost) : ""}</td>
      </tr>
    );
  };
  const total = [...lines, ...extra].reduce((t, l) => t + l.price - (l.cost ?? 0), 0);
  return (
    <tr id={id} className="hidden bg-cream/50 target:table-row">
      <td colSpan={10} className="px-4 pb-4 pt-2">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[1.2px] text-forest">
          <span>{b.what} — activity by activity</span>
          <a href="#" className="normal-case tracking-normal text-sage hover:text-ink">Close ✕</a>
        </div>
        <table className="w-full rounded-xl bg-white text-[12.5px]">
          <thead>
            <tr className="text-left text-[10.5px] uppercase tracking-[1px] text-sage">
              <th className="px-3 py-1.5">Date</th><th className="px-3 py-1.5">Activity</th><th className="px-3 py-1.5">Provider</th>
              <th className="px-3 py-1.5 text-right">Price</th><th className="px-3 py-1.5 text-right">Cost</th>
              <th className="px-3 py-1.5 text-right">Profit</th><th className="px-3 py-1.5 text-right">Margin</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, k) => row(l, k))}
            {extra.map((l, k) => row(l, 100 + k, true))}
            <tr className="border-t-2 border-sand font-semibold">
              <td className="px-3 py-1.5" colSpan={5}>Package profit</td>
              <td className={`px-3 py-1.5 text-right ${neg(total)}`}>{signed(total)}</td>
              <td className="px-3 py-1.5 text-right">{margin(b.profit, b.cost)}</td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
  );
}
