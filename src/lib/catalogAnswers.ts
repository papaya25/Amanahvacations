/* Extra, page-specific answers for a tour / package / park detail page —
   written from Maher's own facts (never invented). `about` opens the
   "About this …" section in plain words AI assistants can quote (no prices:
   they live on the booking card); `faqs` come before the general questions.
   English source; the page translates it per locale. Key: "<kind>:<slug>". */

import type { CatalogKind } from "@/lib/catalogPages";

export type CatalogAnswers = { about?: string; faqs?: { q: string; a: string }[] };

const ANSWERS: Record<string, CatalogAnswers> = {
  "tour:chichen-itza-valladolid": {
    about:
      "Chichén Itzá, one of the New 7 Wonders of the World, is around 2.5 to 3 hours from Playa del Carmen. This private full-day trip pairs it with the colonial town of Valladolid and a swim in two cenotes, Suytun and Samulá. You choose the pickup time — we suggest leaving as early as possible to beat the heat — and every entrance fee is included.",
    faqs: [
      {
        q: "How far is Chichén Itzá from Playa del Carmen?",
        a: "Around 2.5 to 3 hours by road each way, in your private air-conditioned vehicle, with a stop in Valladolid on the way. Water and drinks are complimentary in the van.",
      },
      {
        q: "What time is pickup?",
        a: "You choose. It's a private tour, so we go at your pace. We recommend leaving as early as possible to beat the heat — but that's only our suggestion.",
      },
      {
        q: "Are the entrance fees included?",
        a: "Yes, everything is included: Chichén Itzá, Cenote Suytun and Cenote Samulá.",
      },
      { q: "Is lunch included?", a: "No, lunch isn't included on this tour. Water and drinks are complimentary in the van." },
      {
        q: "Can you climb the pyramid at Chichén Itzá?",
        a: "No. Climbing El Castillo (the Temple of Kukulcán) has been forbidden since 2008 to protect it. Your guide takes you around it and through the rest of the site.",
      },
      {
        q: "Do we have to swim in the cenotes? Is it OK for kids, grandparents and non-swimmers?",
        a: "Life jackets are always included, in sizes XS to XL, and there is always a lifeguard. It involves very little swimming, so it's fine for grandparents and non-swimmers. The cenote water is too cold for babies under 3.",
      },
      {
        q: "What should we bring?",
        a: "A swimsuit, a towel and a change of clothes. Plastic bottles aren't allowed inside the ruins, so bring a reusable water bottle if you want water with you there. Water and drinks are complimentary in the van.",
      },
    ],
  },
};

export const getCatalogAnswers = (kind: CatalogKind, slug: string): CatalogAnswers => ANSWERS[`${kind}:${slug}`] ?? {};
