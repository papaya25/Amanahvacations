/* Extra, page-specific answers for a tour / package / park detail page —
   written from Maher's own facts (never invented). `about` opens the
   "About this …" section in plain words AI assistants can quote (no prices:
   they live on the booking card); `faqs` come before the general questions.
   English source; the page translates it per locale. Key: "<kind>:<slug>". */

import type { CatalogKind } from "@/lib/catalogPages";

/** metaTitle / metaDescription: what Google shows, worded the way people search. */
export type CatalogAnswers = { metaTitle?: string; metaDescription?: string; about?: string; faqs?: { q: string; a: string }[] };

const SNORKEL_HEALTH = {
  q: "Is it suitable during pregnancy or for wheelchair users?",
  a: "No — snorkeling tours aren't suitable during pregnancy or for wheelchair users. Ask us and we'll suggest a tour that works for you.",
};

const ANSWERS: Record<string, CatalogAnswers> = {
  "tour:chichen-itza-valladolid": {
    metaTitle: "Private Chichén Itzá Tour from Playa del Carmen + Cenotes",
    metaDescription:
      "Private guided Chichén Itzá tour from Playa del Carmen with Valladolid and the Suytun and Samulá cenotes. Entrance fees and hotel pickup included, only your group.",
    about:
      "Chichén Itzá, one of the New 7 Wonders of the World, is around 2.5 to 3 hours from Playa del Carmen. This private full-day trip pairs it with the colonial town of Valladolid and a swim in two cenotes, Suytun and Samulá. You choose the pickup time — we suggest leaving as early as possible to beat the heat — and every entrance fee is included.",
    faqs: [
      {
        q: "Should we visit Chichén Itzá or Cobá?",
        a: "Choose Chichén Itzá if seeing one of the New 7 Wonders is your dream. Choose Cobá if you want a shorter drive, fewer people and more shade. We compare them here: [Chichén Itzá or Cobá](/blog/chichen-itza-vs-coba).",
      },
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
    metaTitle: "Private Akumal Tour from Playa del Carmen: Turtles & Cenote",
    metaDescription:
      "Snorkel with sea turtles in Akumal Bay and swim in Cenote Dos Ojos on a private tour from Playa del Carmen. Hotel pickup, about 6 hours.",
    about:
      "This private Akumal tour from Playa del Carmen combines a cenote and the sea in one relaxed day of about 6 hours. You start in the clear, shaded water of Cenote Dos Ojos. Then, in Akumal, you snorkel the reef in Akumal Bay, where sea turtles, tropical fish and coral live. Groups of 4 or more can add The Ultimate Akumal Experience: a small boat along the coast to see Akumal from the sea, then to a spring-fed lagoon to swim and snorkel. Afterwards there is free time on Akumal beach. The turtles are wild, so nobody can promise a sighting. A life jacket is mandatory for everyone in the turtle area.",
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
    metaTitle: "Private Tulum Ruins Tour from Playa del Carmen + Cenote",
    metaDescription:
      "Visit the Tulum ruins with a private guide and swim in Cenote Dos Ojos on a private tour from Playa del Carmen, with hotel pickup and only your group. 6 to 8 hours.",
    about:
      "This private Tulum tour from Playa del Carmen takes you through the walled Maya city on the cliffs above the Caribbean with your own guide, and to Cenote Dos Ojos, one of the best-known cenotes in the region. After the ruins, you choose: relax on the beach below them, or take a short tour of Tulum town. Allow 6 to 8 hours.",
    faqs: [
      {
        q: "Can we swim at the beach below the Tulum ruins?",
        a: "Yes. The beach is open and very beautiful — you can swim there, and there's an optional short snorkeling trip from it too.",
      },
      { q: "Can we visit Tulum town as well?", a: "Yes. On request, we add a tour of Tulum town to your day." },
    ],
  },
  "tour:coba-ruins-cenotes": {
    metaTitle: "Private Cobá Ruins Tour from Playa del Carmen + 2 Cenotes",
    metaDescription:
      "Explore Cobá by bike or tricycle taxi, see the 42-metre Nohoch Mul pyramid and swim in two cenotes on a private tour from Playa del Carmen, with hotel pickup.",
    about:
      "This private Cobá tour from Playa del Carmen takes you to a Maya city still surrounded by jungle, about an hour and a half away by road. You ride between the ruins by bike or sit back in a tricycle taxi, both included, until you reach Nohoch Mul, a pyramid about 42 metres tall. Then you cool off in two nearby cenotes, Choo-Ha and Tankach-Ha. It is a calmer, shadier day than Chichén Itzá.",
    faqs: [
      {
        q: "Is Cobá better than Chichén Itzá?",
        a: "For most families we recommend Cobá: it is closer, calmer and shadier, and you explore it by bike or tricycle taxi. Chichén Itzá is the more famous one. See our full comparison: [Chichén Itzá or Cobá](/blog/chichen-itza-vs-coba).",
      },
      {
        q: "Can we visit Tulum on the same day?",
        a: "Yes. Tulum is on the way between Playa del Carmen and Cobá, so we can pair the two. Tell us when you book and we will plan the day and confirm the price.",
      },
      {
        q: "Can you climb the big pyramid at Cobá?",
        a: "Yes. Nohoch Mul reopened to climbers in December 2025 with a new wooden staircase. Only a small group can go up at a time, and access can close because of weather or maintenance, so we can't guarantee it on the day.",
      },
      {
        q: "Do we walk the whole site?",
        a: "You don't have to. Bikes or a tricycle taxi to get around inside the site are included.",
      },
    ],
  },
  "tour:cozumel-private-boat-snorkeling": {
    metaTitle: "Private Cozumel Snorkeling Tour by Boat from Playa del Carmen",
    metaDescription:
      "Snorkel El Cielo, El Cielito and Cozumel's reefs from your own private boat. Ferry from Playa del Carmen, fresh ceviche and drinks included.",
    about:
      "On this private Cozumel snorkeling tour you take the ferry from Playa del Carmen, about 35 to 45 minutes, then board a boat reserved for your group. You snorkel at El Cielo and El Cielito, the shallow sandbanks known for starfish, and over the Colombia and Palancar reefs. Ceviche, snacks and drinks are included, and the day ends with a short tour of downtown Cozumel.",
    faqs: [
      {
        q: "What's the minimum age?",
        a: "We recommend 5 and up — it's only a recommendation, and the parents decide.",
      },
      { q: "Is the ferry ticket included?", a: "Yes. The ferry from Playa del Carmen to Cozumel (about 35–45 minutes) is included." },
      {
        q: "Is there a minimum group size?",
        a: "You can book from 2 people. The boat is private, so we recommend a group of 4 or more to share the cost.",
      },
      {
        q: "What's in the ceviche? Is there shrimp?",
        a: "The ceviche is normally a mix of seafood, but we prepare it the way you prefer — fish only, no shrimp, or whatever suits you.",
      },
      SNORKEL_HEALTH,
    ],
  },
  "tour:tulum-akumal": {
    metaTitle: "Private Tulum & Akumal Tour from Playa del Carmen",
    metaDescription:
      "Tulum ruins, Cenote Dos Ojos and snorkeling with sea turtles in Akumal, in one private day from Playa del Carmen. Hotel pickup included.",
    about:
      "This private Tulum and Akumal tour fits three of the Riviera Maya's favourite places into one full day from Playa del Carmen: the Maya ruins of Tulum above the sea, a swim in Cenote Dos Ojos, and snorkeling on the reef in Akumal where sea turtles feed. Groups of 4 or more can add a small boat to a spring-fed lagoon (The Ultimate Akumal Experience). It suits visitors with only a few days. If you prefer a slower pace, choose the separate Tulum or Akumal tour instead.",
    faqs: [SNORKEL_HEALTH],
  },
  "tour:ruta-de-cenotes": {
    metaTitle: "Private Ruta de los Cenotes Tour from Playa del Carmen",
    metaDescription:
      "Swim in four cenotes, two open-air and two underground, with a diving platform and water zip line. Private half-day tour from Playa del Carmen with hotel pickup.",
    about:
      "This private half-day tour from Playa del Carmen takes you along the Ruta de los Cenotes to swim in four of them in one jungle park: two open to the sky and two underground. There is also a diving platform and a zip line over the water for anyone who wants them. Life jackets are included.",
    faqs: [
      {
        q: "Is it OK for children? What about the zip line and the diving platform?",
        a: "The cenotes themselves are fine for families, with life jackets included. For the zip line and the diving platform we recommend children aged 10 and up; younger children can swim and enjoy the cenotes without them.",
      },
    ],
  },
  "tour:sian-kaan": {
    metaTitle: "Private Sian Ka'an Tour from Playa del Carmen: Boat & Reef",
    metaDescription:
      "Cruise the lagoons of the Sian Ka'an UNESCO reserve looking for dolphins and turtles, then snorkel the reef. Private tour from Playa del Carmen, hotel pickup.",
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
    metaTitle: "Private Holbox Day Trip from Playa del Carmen by Boat",
    metaDescription:
      "Cenote Yalahau, Isla Pasión, Punta Mosquito and Holbox town in one private day trip from Playa del Carmen, with your own boat, hotel pickup, water and soft drinks on board.",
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
        q: "Are the jet ski and the catamaran both included?",
        a: "Yes. The tour includes parasailing, 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch.",
      },
      { q: "How much does it cost?", a: "This tour is priced on request. Message us on WhatsApp with your date and group size and we'll send you a quote." },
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
