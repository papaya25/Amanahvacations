import { PageHead } from "../AdminUI";
import { listDocuments } from "./actions";
import { listOrders } from "../orders/actions";
import InvoicesClient from "./InvoicesClient";

export const dynamic = "force-dynamic";

export default async function InvoicesPage() {
  const [docs, orders] = await Promise.all([listDocuments(), listOrders()]);
  const invoiced = new Set(docs.filter((d) => d.kind === "invoice" && d.order_id).map((d) => d.order_id));
  // Bookings to start an invoice from: name · service · travel date · status.
  const bookings = (orders ?? []).map((o) => {
    const main = o.items?.find((i) => !i.title.startsWith("Card payment fee") && i.total > 0) ?? o.items?.[0];
    const when = main?.meta?.date || main?.meta?.checkin || "";
    return {
      id: o.id,
      label: [o.customer_name, main?.title, when, o.status].filter(Boolean).join(" · ") + (invoiced.has(o.id) ? " (has an invoice)" : ""),
    };
  });
  return (
    <>
      <PageHead
        eyebrow="Sales"
        title="Invoices & Quotes"
        desc="Booking confirmations (AV folio) and quotes in your Amanah layout. Make one from a booking in Orders & Bookings, or from scratch here for customized tours."
      />
      <InvoicesClient docs={docs} bookings={bookings} />
    </>
  );
}
