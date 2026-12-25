import type { Metadata } from "next";
import { localizeMetadata } from "@/lib/i18n/metadata";
import { breadcrumbSchema, faqSchema, pageAlternates } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import Faq from "@/components/Faq";
import VipClient from "./VipClient";
import { VIP_CONTENT_EN, type VipContent } from "./content";
import { translateMany } from "@/lib/i18n/translate";
import { isLocale, type Locale } from "@/lib/i18n/config";
import "./vip.css";

const FAQS = [
  { q: "Can you plan a whole luxury vacation in the Riviera Maya?", a: "Yes. One team in Playa del Carmen arranges everything: your villa, condo or resort, a private chef, a private yacht, a luxury SUV with a driver, private tours and a 24/7 concierge. You choose what you want and we take care of the details." },
  { q: "Do you offer luxury private tours?", a: "Yes. Every [tour](/tours) is private, only for your group. VIP guests can add a luxury SUV, a private chef or a [private yacht](/destinations/private-yacht), and the day follows your pace." },
  { q: "Which luxury SUVs can I choose?", a: "A Cadillac Escalade, a Chevrolet Suburban or a Ford Expedition, always with a private driver. Use it for the airport, your tours, dinners and evenings out." },
  { q: "Can the private chef cook halal?", a: "Yes. On request, your private chef cooks with halal meat." },
  { q: "How much does a luxury vacation with you cost?", a: "Every VIP trip is tailored, so the price depends on your dates, your group and what you choose. Tell us about your trip and we send you a personal proposal." },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return localizeMetadata(locale, {

  title: "Luxury & VIP Vacations in the Riviera Maya",
  description:
    "Luxury vacations and private tours in the Riviera Maya, planned for you from Playa del Carmen: villa or resort, private chef, yacht, luxury SUV with driver and a 24/7 concierge.",
    alternates: pageAlternates(locale, "/vip"),
  });
}

/* Translate the whole VIP content object for a locale. Everything is flattened
   into one ordered array, translated in one batched call, then reassembled —
   so the client component receives a fully-localized VipContent. Place names
   (Rosewood, Palafitos, etc.) are preserved by the translation prompt. */
async function translateVipContent(locale: Locale): Promise<VipContent> {
  const c = VIP_CONTENT_EN;
  if (locale === "en") return c;

  const flat: string[] = [
    c.heroBadge, c.heroTitle1, c.heroTitleEm, c.heroSub,
    c.introTitle1, c.introTitleEm, c.introText, c.logoTagline,
    c.servicesEyebrow, c.servicesTitle1, c.servicesTitleEm,
    c.activitiesEyebrow, c.activitiesTitle1, c.activitiesTitleEm,
    c.browseBefore, c.browseLink, c.browseAfter,
    c.accomEyebrow, c.accomTitle1, c.accomTitleEm, c.accomNote,
    c.includedLabel, c.includedQuote,
    c.ctaEyebrow, c.ctaHeadline1, c.ctaHeadlineEm, c.ctaPrimary, c.ctaSecondary,
    c.modalEyebrow, c.modalTitle, c.modalText, c.modalWhatsApp, c.modalEmail,
    c.mantra1, c.mantra2, c.mantra3,
    ...c.bodyParas,
    ...c.services.flatMap((s) => [s.title, s.desc]),
    ...c.activities.flatMap((a) => [a.title, a.desc]),
    ...c.accoms.flatMap((a) => [a.tag, a.name, a.desc, a.ideal]),
    ...c.includedList,
  ];

  const t = await translateMany(flat, locale);
  let i = 0;
  const next = () => t[i++];

  const scalars = {
    heroBadge: next(), heroTitle1: next(), heroTitleEm: next(), heroSub: next(),
    introTitle1: next(), introTitleEm: next(), introText: next(), logoTagline: next(),
    servicesEyebrow: next(), servicesTitle1: next(), servicesTitleEm: next(),
    activitiesEyebrow: next(), activitiesTitle1: next(), activitiesTitleEm: next(),
    browseBefore: next(), browseLink: next(), browseAfter: next(),
    accomEyebrow: next(), accomTitle1: next(), accomTitleEm: next(), accomNote: next(),
    includedLabel: next(), includedQuote: next(),
    ctaEyebrow: next(), ctaHeadline1: next(), ctaHeadlineEm: next(), ctaPrimary: next(), ctaSecondary: next(),
    modalEyebrow: next(), modalTitle: next(), modalText: next(), modalWhatsApp: next(), modalEmail: next(),
    mantra1: next(), mantra2: next(), mantra3: next(),
  };
  const bodyParas = c.bodyParas.map(() => next());
  const services = c.services.map(() => ({ title: next(), desc: next() }));
  const activities = c.activities.map(() => ({ title: next(), desc: next() }));
  const accoms = c.accoms.map(() => ({ tag: next(), name: next(), desc: next(), ideal: next() }));
  const includedList = c.includedList.map(() => next());

  return { ...scalars, bodyParas, services, activities, accoms, includedList };
}

export default async function VipPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";
  const content = await translateVipContent(locale);
  const [heading, eyebrow, ...faqTexts] = await translateMany(
    ["Luxury travel questions", "Good to know", ...FAQS.flatMap((f) => [f.q, f.a])],
    locale
  );
  const faqs = FAQS.map((_, i) => ({ q: faqTexts[i * 2], a: faqTexts[i * 2 + 1] }));
  return (
    <main>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Luxury & VIP Vacations", path: "/vip" },
          ]),
          faqSchema(FAQS),
        ]}
      />
      <VipClient content={content} />
      <Faq items={faqs} heading={heading} eyebrow={eyebrow} dark />
    </main>
  );
}
