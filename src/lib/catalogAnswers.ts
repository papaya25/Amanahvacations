/* Extra, page-specific answers for a tour / package / park detail page —
   written from Maher's own facts (never invented). `about` opens the
   "About this …" section in plain words AI assistants can quote (no prices:
   they live on the booking card); `faqs` come before the general questions.
   English source; the page translates it per locale. Key: "<kind>:<slug>". */

import type { CatalogKind } from "@/lib/catalogPages";

export type CatalogAnswers = { about?: string; faqs?: { q: string; a: string }[] };

const SNORKEL_HEALTH = {
  q: "Is it suitable during pregnancy or for wheelchair users?",
  a: "No — snorkeling tours aren't suitable during pregnancy or for wheelchair users. Ask us and we'll suggest a tour that works for you.",
};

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

  "tour:akumal-sea-turtles-cenotes": {
    faqs: [
      {
        q: "From what age can children snorkel with the turtles?",
        a: "We recommend 5 and up, but it's the parents' call — we explain the tour so you can decide. A life jacket is mandatory for everyone in the turtle area.",
      },
      {
        q: "Can non-swimmers do it?",
        a: "With a life jacket, yes, but Akumal involves a lot of swimming, so a non-swimmer may not enjoy it. For non-swimmers we recommend a cenote tour or one without snorkeling.",
      },
      SNORKEL_HEALTH,
    ],
  },
  "tour:tulum-ruins-cenotes": {
    faqs: [
      {
        q: "Can we swim at the beach below the Tulum ruins?",
        a: "Yes. The beach is open and very beautiful — you can swim there, and there's an optional short snorkeling trip from it too.",
      },
      { q: "Can we visit Tulum town as well?", a: "Yes. On request, we add a tour of Tulum town to your day." },
    ],
  },
  "tour:coba-ruins-cenotes": {
    faqs: [
      {
        q: "Can you climb the big pyramid at Cobá?",
        a: "No. Climbing Nohoch Mul is closed to protect it, but you still walk right up to it through the jungle.",
      },
      {
        q: "Do we walk the whole site?",
        a: "You don't have to. Bikes or a tricycle taxi to get around inside the site are included.",
      },
    ],
  },
  "tour:cozumel-private-boat-snorkeling": {
    faqs: [
      {
        q: "What's the minimum age?",
        a: "We recommend 5 and up — it's only a recommendation, and the parents decide.",
      },
      { q: "Is the ferry ticket included?", a: "Yes. The ferry from Playa del Carmen to Cozumel (about 35–45 minutes) is included." },
      {
        q: "What's in the ceviche? Is there shrimp?",
        a: "The ceviche is normally a mix of seafood, but we prepare it the way you prefer — fish only, no shrimp, or whatever suits you.",
      },
      SNORKEL_HEALTH,
    ],
  },
  "tour:tulum-akumal": {
    faqs: [SNORKEL_HEALTH],
  },
  "tour:ruta-de-cenotes": {
    faqs: [
      {
        q: "Is it OK for children? What about the zip line and the diving platform?",
        a: "The cenotes themselves are fine for families, with life jackets included. For the zip line and the diving platform we recommend children aged 10 and up; younger children can swim and enjoy the cenotes without them.",
      },
    ],
  },
  "tour:sian-kaan": {
    faqs: [
      {
        q: "Will we see dolphins?",
        a: "Often, yes — you might see dolphins, sea turtles, crocodiles and many birds. It's a wild reserve, though, so sightings are never guaranteed.",
      },
      { q: "Is lunch included?", a: "No, food isn't included on this tour, so bring snacks or eat before or after." },
      {
        q: "Is it good for kids? It's a long day.",
        a: "Yes, for children over 5. It's a long day, but they can sleep in the van on the way.",
      },
      SNORKEL_HEALTH,
    ],
  },
  "tour:holbox-island": {
    faqs: [
      {
        q: "What time is pickup?",
        a: "You choose, but we recommend 7 to 8 a.m.: it's at least a 2-hour drive from Playa del Carmen to the port of Chiquilá, then a 20–30 minute ferry.",
      },
      { q: "Is lunch included?", a: "No. Lunch is at a beachfront restaurant on the island and you pay for it on the spot. Water and soft drinks on the boat are included." },
      {
        q: "When can we see bioluminescence and flamingos?",
        a: "Bioluminescence is best from about June to October, peaking in July and August, on dark nights near the new moon. Flamingos are most often seen from about April to October. Both are wild, so never guaranteed. Whale shark season runs mid-May to mid-September.",
      },
    ],
  },
  "tour:jungle-adventure": {
    faqs: [
      {
        q: "What's the minimum age? Are there height or weight limits?",
        a: "Children must be at least 6. For the zip lines you need to be at least 1.40 m tall and weigh at least 40 kg.",
      },
      { q: "Which days does it run?", a: "Monday to Saturday." },
      {
        q: "Who shouldn't do it?",
        a: "It isn't recommended during pregnancy or for people with heart, lung or back problems, asthma, diabetes, high blood pressure, or surgery in the last 6 months. A life jacket is mandatory in the water.",
      },
      {
        q: "What should we bring?",
        a: "A swimsuit, water shoes, a change of clothes and some cash. Only mineral sunscreen (zinc or titanium oxide) is allowed in the cenotes. Towels, showers and changing rooms are there.",
      },
    ],
  },
  "tour:playa-del-carmen-adrenaline-tour": {
    faqs: [
      {
        q: "Can two people fly together on the parasail?",
        a: "Yes, you can fly alone or two together. A jet ski takes you to the boat, you take off from its deck, and you choose to land back on the boat or with a splash in the sea.",
      },
      { q: "What's the minimum age for parasailing?", a: "Parasailing is for adults only (18 and over)." },
      {
        q: "Can we choose between the jet ski and the catamaran?",
        a: "Yes: an hour on a jet ski, a private catamaran snorkeling trip, or both. Tell us when you book.",
      },
      { q: "How much does it cost?", a: "The price depends on the activities you choose. Message us on WhatsApp and we'll send you a quote." },
    ],
  },
  "package:family-tour": {
    faqs: [
      {
        q: "What's the youngest age you'd recommend this package for?",
        a: "Around 4 years old and up.",
      },
    ],
  },
  "package:honeymoon-escape": {
    faqs: [
      {
        q: "What's in the romantic dinner? Is it alcohol-free?",
        a: "Yes, it's completely alcohol-free. It's a private dinner on the beach from 7 to 9 p.m., after a one-hour stroll along Quinta Avenida: a salad of lettuce, fresh vegetables, walnuts and grilled fresh tuna with lemon vinaigrette; cream of corn soup with goat cheese; jumbo shrimp with hollandaise sauce and Parmesan asparagus; and chocolate cake for dessert. Included: private transportation to the restaurant, non-alcoholic drinks, torches on each side of the table, a candlelit path, the beach setup and a private waiter. A hotel day pass (spa, pool and beach) can be added for an extra fee. Please book at least a day ahead and tell us about any food allergies.",
      },
    ],
  },
  "park:akumal-monkey-sanctuary": {
    faqs: [
      {
        q: "Can children hold or touch the monkeys?",
        a: "Yes — kids can see, touch and hold them. Bring mosquito repellent: there are a lot of mosquitoes there.",
      },
    ],
  },
};

export const getCatalogAnswers = (kind: CatalogKind, slug: string): CatalogAnswers => ANSWERS[`${kind}:${slug}`] ?? {};
