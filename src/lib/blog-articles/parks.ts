import type { Article } from "./types";

/* Maher (2026-12-14): Xcaret + Xel-Há = families; Xplor = adrenaline lovers,
   especially Xplor Fuego at night; lockers + buffet included. Research checked
   on official xcaret.com FAQs 2026-12-14: buffet/lockers at Xcaret come with
   the Plus ticket (the one we sell); Xenses has no food; Xplor/Fuego 5+,
   closed Sundays; under-5s free at the parks, 5–11 pay a child price. */

export const parks: Article = {
  slug: "xcaret-vs-xel-ha-vs-xplor",
  category: "Parks",
  title: "Xcaret vs Xel-Há vs Xplor: Which Park for Your Family?",
  metaTitle: "Xcaret vs Xel-Há vs Xplor (and Xplor Fuego): Which Park Is Best for Your Family?",
  description:
    "Xcaret, Xel-Há, Xplor or Xplor Fuego? A local comparison from Playa del Carmen: who each park suits, minimum ages, what's included (buffet, lockers), hours and how far each is — so you pick the right one.",
  excerpt:
    "Which Xcaret park suits whom, from what age, and what's included — a straight comparison from a local tour operator, so you spend your park day in the right place.",
  keywords: [
    "Xcaret vs Xel-Ha",
    "Xcaret vs Xplor",
    "Xplor Fuego age",
    "best park Riviera Maya for kids",
    "Xel-Ha all inclusive what's included",
    "Xcaret Plus buffet lockers",
  ],
  eyebrow: "Parks · Riviera Maya",
  subtitle: "A straight answer on which park suits your family — and from what age",
  hero: "/images/act-xcaret.jpg",
  heroAlt: "Swimmers in the turquoise underground river at Xcaret near Playa del Carmen",
  published: "2026-12-14",
  updated: "2026-12-14",
  intro: [
    "The Xcaret group runs the most famous parks on the Riviera Maya, and nearly every family who books with us asks the same question: which one should we choose? They look alike in the brochures, but they are very different days out.",
    "Here is the short answer. Xcaret and Xel-Há are the best parks for families with children. Xplor is for adrenaline lovers — and Xplor Fuego, the same park at night, is the one teenagers and adults rave about. Below is everything else you need to decide.",
  ],
  sections: [
    {
      id: "compare",
      title: "The four parks at a glance",
      blocks: [
        { table: {
          head: ["Park", "Best for", "Ages", "Day & hours"],
          rows: [
            ["[Xcaret Plus](/parks/xcaret-plus)", "Families of all ages; culture, wildlife, the evening show", "All ages; under-5s free", "Full day into the night, daily 8:30 a.m.–10 p.m."],
            ["[Xel-Há](/parks/xel-ha)", "Families who love snorkelling and floating", "All ages; under-5s free", "Full day, daily 8:30 a.m.–6 p.m."],
            ["[Xplor](/parks/xplor)", "Adrenaline lovers: zip-lines, rafting, amphibious vehicles", "5 and up, with height limits", "Day, Mon–Sat 9 a.m.–5 p.m. (closed Sundays)"],
            ["[Xplor Fuego](/parks/xplor-fuego)", "Teens and adults: zip-lines by torchlight", "5 and up, with height limits", "Night, Mon–Sat 5:30–11 p.m."],
          ],
        } },
        { p: "Children under 5 enter the parks free, and children from 5 to 11 pay a reduced child price. Hours change by season, so we confirm them when you book." },
      ],
    },
    {
      id: "xcaret",
      title: "Xcaret: the best all-round family day",
      blocks: [
        { p: "Xcaret is about 15 minutes south of Playa del Carmen. It is part nature park, part celebration of Mexican culture: underground rivers to float through, a coral-reef aquarium, a butterfly pavilion, an aviary, beaches and jungle paths. The day ends with Xcaret México Espectacular, a two-hour show of Mexico's history, music and dance — the moment most families remember." },
        { p: "Why it works for families: there is something for every age, a dedicated children's play area, and strollers can be rented inside. It is one of the few big attractions that is genuinely good with a baby or toddler." },
        { p: "What's included: we sell the Xcaret Plus ticket, which adds the buffet lunch, lockers and snorkel gear to regular admission. With a regular ticket, food and lockers are extra — so check which ticket you are comparing." },
      ],
    },
    {
      id: "xelha",
      title: "Xel-Há: a natural aquarium for snorkellers",
      blocks: [
        { p: "Xel-Há is about 40 minutes south of Playa del Carmen, where a river meets the sea in a huge natural inlet full of fish. The day is about snorkelling, floating down the river on an inner tube, cenotes and relaxing — calm, outdoors and very easy with children." },
        { p: "What's included: the all-inclusive ticket covers breakfast, lunch and snacks, lockers, a towel, snorkel gear, life jackets, inner tubes and bicycles. You really do not need to bring anything except swimwear and biodegradable sunscreen." },
        { img: "/images/dest/snorkeling-hero.jpg", alt: "Snorkellers floating over a reef in clear Caribbean water" },
      ],
    },
    {
      id: "xplor",
      title: "Xplor and Xplor Fuego: for adrenaline lovers",
      blocks: [
        { p: "Xplor sits next to Xcaret. It is pure adventure: two zip-line circuits over the jungle, amphibious vehicles you drive yourself through caves and jungle, rafting along an underground river and swimming through a cave of stalactites. The buffet, snacks, soft drinks and a locker are included." },
        { p: "Xplor Fuego is the same park after dark, lit by torches and fire — and our favourite of the two for teenagers and adults. Dinner buffet included." },
        { p: "Ages: the activities are for children 5 and up, and each one has a minimum height (the zip-lines need at least 1.10 m). Only adults with a driving licence can drive the amphibious vehicles. Not one for toddlers." },
        { p: "If your family wants the thrills without the crowds, our private [Jungle Adventure](/tours/jungle-adventure) (cenotes, zip-lines, rappel and kayak, ages 6 and up) is a smaller, more personal alternative." },
      ],
    },
    {
      id: "xenses",
      title: "What about Xenses?",
      blocks: [
        { p: "[Xenses](/parks/xenses) is a half-day park of optical illusions and sensory paths — fun, and great for photos, but not a full day. Lockers are included; food is not. It pairs well with a free afternoon on the beach." },
      ],
    },
    {
      id: "choose",
      title: "So which one should you choose?",
      blocks: [
        { list: [
          "Babies, toddlers and grandparents in the group: Xcaret Plus.",
          "Kids who love the water and snorkelling: Xel-Há.",
          "Teens and adults who want adrenaline: Xplor by day or Xplor Fuego at night.",
          "Only half a day free: Xenses.",
        ] },
        { p: "Every park ticket we sell includes private round-trip transport from your hotel or villa, so you skip the shared buses. Travelling with small children? Read our guide to [travelling with toddlers and kids](/blog/travelling-with-kids-riviera-maya)." },
      ],
    },
  ],
  faqs: [
    { q: "Which is better for kids, Xcaret or Xel-Há?", a: "Both are excellent. Xcaret suits all ages, including babies and toddlers, with a children's area, wildlife and the evening show. Xel-Há is best for children who enjoy snorkelling and floating in calm water." },
    { q: "What is the minimum age for Xplor and Xplor Fuego?", a: "5 years old, and each activity has a minimum height — the zip-lines need at least 1.10 m. Neither park is suitable for toddlers." },
    { q: "Do the parks include food and lockers?", a: "Xcaret Plus, Xel-Há all-inclusive, Xplor and Xplor Fuego include a buffet and a locker. Xenses includes a locker but no food." },
    { q: "Do children pay full price?", a: "No. Children under 5 enter free, and children from 5 to 11 pay a reduced child price." },
    { q: "Is Xplor open on Sundays?", a: "No. Xplor and Xplor Fuego are open Monday to Saturday." },
  ],
  cta: {
    title: "Book your park day with private transport",
    text: "Pick your park and your date, and we will collect you from your hotel or villa in a private, air-conditioned van.",
    buttons: [
      { label: "See all parks", href: "/parks" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
