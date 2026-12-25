import type { Metadata } from "next";
import { localizeMetadata } from "@/lib/i18n/metadata";
import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Faq from "@/components/Faq";
import { breadcrumbSchema, faqSchema, pageAlternates } from "@/lib/seo";
import { translateMany } from "@/lib/i18n/translate";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getSavedTransfers } from "@/lib/content/addons";
import Price from "@/components/Price";

// Same defaults checkout uses if the admin never saved transfer settings.
const DEFAULT_TIERS = [
  { label: "1–3 people (per trip)", price: 1300 },
  { label: "4–6 people (per trip)", price: 1500 },
  { label: "7–8 people (per trip)", price: 1800 },
  { label: "9+ people (per trip)", price: 2000 },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return localizeMetadata(locale, {

  title: "Cancún Airport Transfers — Private to Playa del Carmen & Tulum",
  description:
    "Private transfer from Cancún airport to Playa del Carmen from 1,300 MXN per trip for up to 3 people. Meet & greet, flight tracking, child seats, only your group. Tulum and the Riviera Maya too.",
  keywords: [
    "Cancun airport transfer",
    "Cancun airport to Playa del Carmen",
    "Cancun airport to Tulum",
    "private airport transfer Riviera Maya",
    "airport shuttle Playa del Carmen",
  ],
  openGraph: {
    type: "website",
    title: "Private Cancún Airport Transfers | Amanah Vacations",
    description:
      "Land relaxed. Private, air-conditioned transfers from Cancún airport to anywhere in the Riviera Maya — meet & greet included.",
    url: "/airport-transfers",
    images: ["/images/hero-beaches.jpg"],
  },
    alternates: pageAlternates(locale, "/airport-transfers"),
  });
}

const FEATURES = [
  { title: "Meet & Greet at Arrivals", desc: "Your driver waits for you inside the terminal with a sign — no hunting for taxis, no negotiating." },
  { title: "Private, Air-Conditioned Vans", desc: "Just your group and your luggage. Cold water on board and room to stretch out after the flight." },
  { title: "Flight Tracking", desc: "We monitor your flight — if you're delayed, your driver adjusts. No stress, no extra charge." },
  { title: "Child Seats on Request", desc: "Traveling with little ones? Tell us the ages and we'll have the right seats installed." },
  { title: "Any Destination in the Riviera Maya", desc: "Playa del Carmen, Tulum, Akumal, Puerto Aventuras, hotels or private villas — door to door." },
  { title: "Round Trip or One Way", desc: "Book your arrival, your departure, or both — we'll schedule the return pickup around your flight." },
];

const faqsFor = (tiers: { label: string; price: number }[]) => [
  {
    q: "How much does a private transfer from Cancún airport to Playa del Carmen cost?",
    a: `A private one-way transfer between Cancún airport and Playa del Carmen is priced per trip, not per person: ${tiers
      .map((t) => `${t.price.toLocaleString("en-US")} MXN for ${t.label.replace(/\s*\(.*\)/, "")}`)
      .join(", ")}. For Tulum and other destinations, message us for the price. Transfers are already included in all our packages, and you can add one to any booking at checkout.`,
  },
  {
    q: "How long is the drive from Cancún airport to Playa del Carmen or Tulum?",
    a: "Around 45–60 minutes to Playa del Carmen and about 1 hour 45 minutes to Tulum, depending on traffic and your exact hotel or villa.",
  },
  {
    q: "What happens if my flight is delayed?",
    a: "Nothing changes for you — we track your flight and your driver adjusts to the actual arrival time at no extra cost.",
  },
  {
    q: "Is the transfer really private?",
    a: "Yes. Like everything at Amanah Vacations, your transfer is only for your group — no shared shuttles, no waiting for other passengers, no extra stops.",
  },
];

export default async function AirportTransfersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";

  const saved = await getSavedTransfers();
  const tiers = saved?.tiers?.filter((t) => t.price > 0).length ? saved.tiers.filter((t) => t.price > 0) : DEFAULT_TIERS;
  const FAQS = faqsFor(tiers);

  const texts = await translateMany(
    [
      "Door to Door · Just Your Group",
      "Private Cancún airport transfers,",
      "done right",
      "Your vacation starts the moment you land — not after a chaotic taxi line. Amanah Vacations, a private tour operator based in Playa del Carmen, collects you inside the terminal and drives you straight to your hotel or villa in Playa del Carmen, Tulum, or anywhere in the Riviera Maya, in a private air-conditioned van with cold water waiting. Every transfer is exclusively for your group.",
      "Simple pricing,",
      "per trip, not per person",
      "One fixed price for your whole private van, one way, between Cancún airport and Playa del Carmen. Going to Tulum or somewhere else? Message us for the price. Add it to any booking at checkout or message us your flight details. Transfers are already included in all our packages.",
      "Get a Quote on WhatsApp →",
      "Contact Us",
      "Airport transfers — good to know",
      "Good to know",
      ...FEATURES.map((f) => f.title),
      ...FEATURES.map((f) => f.desc),
      ...FAQS.map((f) => f.q),
      ...FAQS.map((f) => f.a),
      ...tiers.map((t) => t.label),
    ],
    locale
  );
  const [
    labelDoorToDoor,
    heroTitle1,
    heroTitle2,
    intro,
    priceTitle1,
    priceTitle2,
    priceText,
    ctaWhatsapp,
    ctaContact,
    faqHeading,
    faqEyebrow,
  ] = texts;
  let cursor = 11;
  const featureTitles = texts.slice(cursor, (cursor += FEATURES.length));
  const featureDescs = texts.slice(cursor, (cursor += FEATURES.length));
  const translatedFeatures = FEATURES.map((f, i) => ({ title: featureTitles[i], desc: featureDescs[i] }));
  const faqQs = texts.slice(cursor, (cursor += FAQS.length));
  const faqAs = texts.slice(cursor, (cursor += FAQS.length));
  const translatedFaqs = FAQS.map((f, i) => ({ q: faqQs[i], a: faqAs[i] }));
  const tierLabels = texts.slice(cursor, (cursor += tiers.length));

  return (
    <main className="bg-cream">
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Airport Transfers", path: "/airport-transfers" },
          ]),
          faqSchema(FAQS),
        ]}
      />

      {/* Hero */}
      <section className="relative flex min-h-[44vh] items-end overflow-hidden md:min-h-[52vh]">
        <Image
          src="/images/hero-beaches.jpg"
          alt="Arriving relaxed to the white-sand beaches of the Riviera Maya"
          unoptimized
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(10,26,16,0.85) 0%, rgba(10,26,16,0.3) 55%, rgba(10,26,16,0.1) 100%)",
          }}
        />
        <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 pb-[clamp(28px,4vw,52px)] pt-24 lg:px-8">
          <div className="mb-3 flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[3px] text-gold">
            <span aria-hidden className="h-[1.5px] w-[26px] bg-gold" />
            {labelDoorToDoor}
          </div>
          <h1 className="max-w-[760px] font-serif text-[clamp(34px,4.6vw,58px)] font-semibold leading-[1.02] tracking-[-1px] text-white">
            {heroTitle1}{" "}
            <em className="italic text-gold">{heroTitle2}</em>
          </h1>
        </div>
      </section>

      {/* Intro + features */}
      <section className="mx-auto max-w-[1320px] px-5 py-[clamp(44px,5.5vw,80px)] lg:px-8">
        <p className="max-w-[680px] text-[clamp(14px,1.1vw,16px)] leading-[1.85] text-ink/80">
          {intro}
        </p>

        <div className="mt-[clamp(28px,3.5vw,48px)] grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {translatedFeatures.map((f, i) => (
            <div
              key={f.title}
              className="rounded-[18px] border border-sand bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-forest/40 hover:shadow-[0_16px_40px_rgba(28,43,30,0.10)]"
            >
              <div className="mb-3 font-serif text-[26px] font-semibold italic leading-none text-gold">
                {String(i + 1).padStart(2, "0")}
              </div>
              <h2 className="mb-2 font-serif text-[19px] font-semibold leading-tight text-ink">{f.title}</h2>
              <p className="text-[13px] leading-[1.7] text-sage">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Pricing / CTA band */}
        <div className="mt-[clamp(32px,4vw,56px)] rounded-[24px] bg-night px-6 py-[clamp(32px,4vw,52px)] text-center">
          <h2 className="font-serif text-[clamp(24px,2.6vw,36px)] font-semibold text-white">
            {priceTitle1} <em className="italic text-gold">{priceTitle2}</em>
          </h2>
          <div className="mx-auto mt-6 grid max-w-[560px] gap-3 sm:grid-cols-2">
            {tiers.map((t, i) => (
              <div key={t.label} className="rounded-[16px] border border-white/15 bg-white/[0.04] px-5 py-4">
                <div className="font-serif text-[30px] font-semibold text-gold">
                  <Price mxn={t.price} />
                </div>
                <div className="mt-1 text-[13px] text-white/70">{tierLabels[i]}</div>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-4 max-w-[520px] text-[13.5px] leading-[1.75] text-white/60">
            {priceText}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="https://wa.me/529903516948?text=Hello%20Amanah%20Vacations!%20I'd%20like%20a%20quote%20for%20a%20private%20airport%20transfer."
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-gradient-to-br from-terracotta to-gold px-7 py-3 text-[14px] font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(200,105,58,0.42)]"
            >
              {ctaWhatsapp}
            </a>
            <Link
              href="/contact"
              className="rounded-full border-[1.5px] border-white/40 px-6 py-3 text-[14px] font-medium text-white transition hover:border-white hover:bg-white hover:text-ink"
            >
              {ctaContact}
            </Link>
          </div>
        </div>
      </section>

      <Faq items={translatedFaqs} heading={faqHeading} eyebrow={faqEyebrow} />
    </main>
  );
}
