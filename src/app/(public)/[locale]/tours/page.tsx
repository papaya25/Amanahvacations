import type { Metadata } from "next";
import { localizeMetadata } from "@/lib/i18n/metadata";
import { Caveat } from "next/font/google";
import ToursClient from "./ToursClient";
import { TOURS, parseTierPrices, type Tour } from "./data";
import JsonLd from "@/components/JsonLd";
import Faq from "@/components/Faq";
import { breadcrumbSchema, faqSchema, itemListSchema, productOfferSchema, pageAlternates } from "@/lib/seo";
import { getFaqs } from "@/lib/content/faq";
import { getSavedTours } from "@/lib/content/tours";
import { translateMany } from "@/lib/i18n/translate";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { tourPath } from "@/lib/catalogSlugs";
import "./tours.css";

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return localizeMetadata(locale, {

  title: "Private Tours & Day Trips from Playa del Carmen | Riviera Maya",
  description:
    "Private tours from Playa del Carmen: Chichén Itzá, Tulum ruins, Cobá, cenotes, snorkeling with sea turtles in Akumal, Cozumel reefs, Holbox and Isla Contoy. Family-safe, halal-friendly, hotel pickup included.",
  keywords: [
    "private tours Playa del Carmen",
    "Riviera Maya tours",
    "Chichén Itzá tour",
    "Tulum tour",
    "Akumal snorkeling tour",
    "cenote tour Playa del Carmen",
    "Cozumel snorkeling",
    "things to do Riviera Maya",
  ],
  openGraph: {
    type: "website",
    title: "Private Tours & Day Trips from Playa del Carmen",
    description:
      "Private day trips across the Riviera Maya & Yucatán — Chichén Itzá, Tulum, cenotes, Akumal turtles and more. Just for your group.",
    url: "/tours",
    images: ["/images/tours/chichen.jpg"],
  },
    alternates: pageAlternates(locale, "/tours"),
  });
}

// Lightweight summary for structured data (MXN, per person "from" — the
// per-person rate at the largest group size, where the group discount peaks).
const TOUR_SUMMARY = [
  { name: "Akumal Sea Turtles, Snorkeling & Cenotes", price: 2483, img: "/images/tours/akumalcenotes.jpg" },
  { name: "Tulum Ruins & Cenotes", price: 3325, img: "/images/tours/tulumcenotes.jpg" },
  { name: "Coba Ruins & Jungle Cenotes", price: 2950, img: "/images/tours/cobacenotes.jpg" },
  { name: "Cozumel Private Boat Snorkeling", price: 2150, img: "/images/tours/cozumel.jpg" },
  { name: "Tulum & Akumal", price: 3660, img: "/images/tours/akumaltulum.jpg" },
  { name: "Chichen Itza & Valladolid", price: 4450, img: "/images/tours/chichen.jpg" },
  { name: "Ruta de Cenotes", price: 2417, img: "/images/tours/rutacenotes.jpg" },
];

const FAQS = [
  {
    q: "Are your tours private or shared?",
    a: "Every tour is 100% private — it's only your group, never combined with other travelers. Every tour includes private, air-conditioned transport with hotel or villa pickup, and our Cobá and Chichén Itzá tours include a private guide at the site.",
  },
  {
    q: "Do you pick us up from our hotel in Playa del Carmen or Tulum?",
    a: "Yes. Private round-trip pickup from your hotel or villa in Playa del Carmen, Tulum and the surrounding Riviera Maya is included in every tour. Landing in Cancún? We also run [private airport transfers from Cancún Airport](/airport-transfers) straight to your hotel.",
  },
  {
    q: "Are the tours family-friendly and halal-friendly?",
    a: "Both. Our tours are designed to be comfortable for families and all ages, and we regularly host Muslim travelers — halal dining and prayer arrangements can be added on request. See how our [halal-friendly private tours](/halal) work.",
  },
  {
    q: "How far in advance should I book a tour?",
    a: "We ask for at least 24 hours' notice so we can arrange your private transport and, where included, your guide. For popular dates and seasonal experiences like whale sharks, earlier is better.",
  },
  {
    q: "What's the difference between a tour and a package?",
    a: "A tour is a single private day trip. A package bundles several days of experiences (with optional accommodation) at a better combined price. See our Packages page to compare.",
  },
];

export default async function ToursPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";

  const [faqs, dbTours] = await Promise.all([getFaqs("tours", FAQS), getSavedTours()]);

  // Structured data follows the live tour list once the admin has saved one.
  // Tiered tours report the per-person rate at the largest group ("from").
  const summary = dbTours
    ? dbTours
        .filter((t) => !t.onreq)
        .map((t) => {
          const tiers = parseTierPrices(t.prices);
          let from = t.offer > 0 && t.offer < t.price ? t.offer : t.price;
          let high: number | undefined;
          let offerCount: number | undefined;
          if (tiers) {
            const paxes = Object.keys(tiers).map(Number).sort((a, b) => a - b);
            const top = paxes[paxes.length - 1];
            from = Math.round(tiers[top] / top);
            high = Math.round(tiers[paxes[0]] / paxes[0]);
            offerCount = paxes.length;
          }
          return { name: t.name, price: from, high, offerCount, img: t.img, url: tourPath(t.key) };
        })
        .filter((t) => t.price > 0)
    : TOUR_SUMMARY;

  const translatedTours = dbTours
    ? await Promise.all(
        dbTours.map(async (t) => {
          const stopTexts = await translateMany(
            [t.name, t.sub, t.dur, ...t.stops.map((s) => s.place), ...t.stops.map((s) => s.desc)],
            locale
          );
          const n = t.stops.length;
          return {
            ...t,
            name: stopTexts[0],
            sub: stopTexts[1],
            dur: stopTexts[2],
            stops: t.stops.map((s, i) => ({ ...s, place: stopTexts[3 + i], desc: stopTexts[3 + n + i] })),
          };
        })
      )
    : dbTours;

  const faqTexts = await translateMany(
    [...faqs.map((f) => f.q), ...faqs.map((f) => f.a)],
    locale
  );
  const translatedFaqs = faqs.map((f, i) => ({
    q: faqTexts[i],
    a: faqTexts[faqs.length + i],
  }));
  const [faqHeading, faqEyebrow] = await translateMany(
    ["Tours — frequently asked questions", "Good to know"],
    locale
  );

  // Translate the built-in tour list for display (names, subtitles, durations,
  // descriptions and itinerary stop labels). The `key` is preserved so
  // server-side price verification still matches by tour_key.
  const defaultTours: Tour[] | undefined =
    locale === "en"
      ? undefined
      : await Promise.all(
          TOURS.map(async (t) => {
            const flat = await translateMany(
              [t.name, t.sub, t.dur, t.desc, ...t.stops.flatMap((s) => [s[0], s[1], s[2]])],
              locale
            );
            let i = 0;
            const name = flat[i++];
            const sub = flat[i++];
            const dur = flat[i++];
            const desc = flat[i++];
            const stops = t.stops.map((): [string, string, string] => [flat[i++], flat[i++], flat[i++]]);
            return { ...t, name, sub, dur, desc, stops };
          })
        );

  return (
    <main className={caveat.variable}>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Tours", path: "/tours" },
          ]),
          itemListSchema(summary.map((t) => ({ name: t.name, url: (t as { url?: string }).url ?? "/tours" }))),
          ...summary.map((t) =>
            productOfferSchema({
              name: t.name,
              description: `${t.name} — a private tour from Playa del Carmen with Amanah Vacations.`,
              image: t.img,
              url: (t as { url?: string }).url ?? "/tours",
              priceMXN: t.price,
              highMXN: (t as { high?: number }).high,
              offerCount: (t as { offerCount?: number }).offerCount,
            })
          ),
          faqSchema(faqs),
        ]}
      />
      <ToursClient dbTours={translatedTours ?? undefined} defaultTours={defaultTours} />
      <Faq items={translatedFaqs} heading={faqHeading} eyebrow={faqEyebrow} />
    </main>
  );
}
