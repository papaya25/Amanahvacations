import { listOrders } from "./actions";
import OrdersClient from "./OrdersClient";
import { listDocuments } from "../invoices/actions";
import { folioLabel } from "@/lib/invoiceDoc";
import { getSavedTours } from "@/lib/content/tours";
import { getAllPackages } from "@/lib/content/packages";
import { TOURS, parseTierPrices, tourTotalFor } from "@/app/(public)/[locale]/tours/data";
import { ACTIVITIES } from "@/app/(public)/[locale]/packages/data";
import { getSavedAddons } from "@/lib/content/addons";
import { getCosts, itemCost } from "../profits/profit-data";
import type { CartItem } from "@/lib/cart";
import { PARKS } from "@/app/(public)/[locale]/parks/data";
import { getPartners } from "@/lib/content/partners";

// Always show the latest bookings.
export const dynamic = "force-dynamic";

export default async function OrdersAdminPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams;
  const [orders, tours, packages, partners, addons, costs, docs] = await Promise.all([
    listOrders(),
    getSavedTours(),
    getAllPackages(),
    getPartners(),
    getSavedAddons(),
    getCosts(),
    listDocuments(),
  ]);
  // Pickers for the manual-order form: id/key + display name.
  const tourOptions = (tours ?? TOURS.filter((t) => t.key).map((t) => ({ key: t.key!, name: t.name })))
    .map((t) => ({ id: t.key, name: t.name }))
    .filter((t) => t.id);
  const packageOptions = (packages ?? []).map((p) => ({ id: p.id, name: p.name }));
  const parkOptions = PARKS.map((p) => ({ id: p.id, name: p.name }));

  /* Customized package: suggestions while typing an activity, with our price and
     cost for 1–10 people (admin-only page, so costs may reach the browser here). */
  const SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const costFor = (meta: Record<string, string>, name: string, n: number) =>
    itemCost({ id: "", kind: "activity", title: name, details: [], total: 0, people: n, meta } as CartItem, costs.rows);
  const tourList = tours ?? TOURS.filter((t) => t.key).map((t) => ({ key: t.key!, name: t.name, prices: t.groupPrices as unknown as Record<string, number> }));
  const activityCatalog = [
    ...tourList.map((t) => {
      const tiers = parseTierPrices(t.prices);
      return {
        name: t.name,
        price: SIZES.map((n) => (tiers ? tourTotalFor({ groupPrices: tiers, price: 0 }, n) : null)),
        cost: SIZES.map((n) => costFor({ tour_key: t.key }, t.name, n)),
      };
    }),
    ...ACTIVITIES.filter((a) => !tourList.some((t) => t.key === a.id)).map((a) => {
      const s = addons?.find((x) => x.id === a.id);
      const unit = s && !s.onRequest && s.price > 0 ? (s.offer && s.offer < s.price ? s.offer : s.price) : a.inCart && a.price ? a.price : 0;
      return {
        name: s?.name ?? a.name,
        price: SIZES.map((n) => (a.groupPrices ? tourTotalFor(a, n) : unit ? unit * n : null)),
        cost: SIZES.map((n) => costFor({ activity_id: a.id }, a.name, n)),
      };
    }),
  ];
  return (
    <OrdersClient
      initial={orders ?? []}
      openId={open}
      tourOptions={tourOptions}
      packageOptions={packageOptions}
      parkOptions={parkOptions}
      activityCatalog={activityCatalog}
      invoiceOptions={docs.map((d) => ({ id: d.id, name: [folioLabel(d.folio) || (d.kind === "quote" ? "Quote" : "Draft"), d.data.client, d.data.service].filter(Boolean).join(" · ") }))}
      partners={partners.map((p) => ({ name: p.name, affiliate: p.affiliate, provider: p.provider }))}
    />
  );
}
