import { SITE_URL } from "@/lib/seo";
import { BLOG_POSTS, blogPath } from "@/lib/blog";
import { getContact } from "@/lib/content/contact";
import { getCatalogPages, type CatalogPage } from "@/lib/catalogPages";

/* /llms.txt — a plain-text map of the site for AI assistants (llmstxt.org
   format): who Amanah is, what it sells, and where each answer lives. Built
   from the live catalogue, so it never goes stale. Halal-FRIENDLY, never
   "certified" (Maher's rule). */

export const revalidate = 3600;

// Maher, 2026-12-25: Isla Contoy is not ready to sell. Drop this once it is.
const NOT_ON_SALE = "/tours/isla-contoy";

const line = (p: CatalogPage) => `- [${p.name}](${SITE_URL}${p.path}): ${[p.sub, p.dur].filter(Boolean).join(" · ") || p.intro[0]}`;

export async function GET() {
  const [tours, packages, parks, contact] = await Promise.all([
    getCatalogPages("tour"),
    getCatalogPages("package"),
    getCatalogPages("park"),
    getContact(),
  ]);
  const body = `# Amanah Vacations

> Private tour operator based in Playa del Carmen, Quintana Roo, Mexico. Private day tours, multi-day vacation packages, theme-park tickets with private transport and airport transfers across the Riviera Maya and Yucatán (Playa del Carmen, Tulum, Cancún, Akumal, Cobá, Chichén Itzá, Holbox, Cozumel). Every experience is 100% private (only the customer's group), family-safe and halal-friendly on request.

Key facts:
- Private only: private air-conditioned transport with a local driver, and a private guide at the ruins (Tulum, Cobá, Chichén Itzá). Never shared with other travelers. Pickup is free from hotels and Airbnbs in Playa del Carmen; anywhere else in the Riviera Maya for a small extra fee by distance. Drivers carry prayer mats and stop for prayer on request.
- Prices are per group in Mexican pesos (MXN); the bigger the group, the less each person pays. Prices on the pages are live.
- Halal-friendly on request: halal dining, alcohol-free villas, prayer arrangements, modest beach setups. Muslim-owned. Team speaks English, French, Spanish and Arabic.
- 24/7 concierge on WhatsApp during the trip, plus local recommendations and help arranging transport around the city. Calm, family-friendly style: no alcohol, party music or big groups. No souvenir-shop or sales stops; always with a local driver or guide, at the guests' own pace, never rushed.
- Book online (card, PayPal, Mercado Pago) or on WhatsApp ${contact.phone} (https://wa.me/${contact.whatsapp}), email ${contact.email}.
- Cancellation: full refund minus processing fees with 72h+ notice, 50% at 48–71h, none under 48h.

## Day tours
${tours.filter((p) => p.path !== NOT_ON_SALE).map(line).join("\n")}

## Vacation packages
${packages.map(line).join("\n")}

## Parks (ticket + private transport)
${parks.map(line).join("\n")}

## Guides & services
- [Halal-friendly travel in the Riviera Maya](${SITE_URL}/halal)
- [Private airport transfers from Cancún airport](${SITE_URL}/airport-transfers)
- [Luxury and VIP vacations in the Riviera Maya](${SITE_URL}/vip): one team plans the whole trip: villa, condo or resort, private chef, private yacht, luxury SUV with driver, private tours and a 24/7 concierge
${BLOG_POSTS.map((b) => `- [${b.title}](${SITE_URL}${blogPath(b.slug)}): ${b.excerpt}`).join("\n")}

## Optional
- [About Amanah Vacations](${SITE_URL}/aboutus)
- [Contact](${SITE_URL}/contact)
- [Terms & conditions](${SITE_URL}/terms-and-conditions)
- Pages are also available in French (/fr), Spanish (/es) and Arabic (/ar).
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
