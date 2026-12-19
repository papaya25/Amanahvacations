import type { Article } from "./types";

/* Researched at Maher's request. What Amanah sells: tennis lessons (800 MXN/h,
   packages/data.ts), adrenaline tour, Jungle Adventure, Cozumel boat, Xplor.
   Diving, golf, padel and kitesurfing are general advice, not our products. */

export const sports: Article = {
  slug: "sports-playa-del-carmen",
  category: "Sports",
  title: "Sports in Playa del Carmen",
  metaTitle: "Sports in Playa del Carmen: Diving, Golf, Tennis, Padel, Kitesurfing & More",
  description:
    "Staying active in Playa del Carmen: snorkelling and diving, bull shark season, golf at Mayakoba and Playacar, tennis and padel, kitesurfing near Cancún, parasailing and zip-lines, with the best months and who each sport suits.",
  excerpt:
    "Diving, golf, tennis, padel, kitesurfing and zip-lines: what you can do, the best months for each, and what works for children.",
  keywords: [
    "sports Playa del Carmen",
    "tennis lessons Playa del Carmen",
    "padel Playa del Carmen",
    "golf Playa del Carmen",
    "bull shark diving season Playa del Carmen",
    "kitesurfing Cancun Isla Blanca",
  ],
  eyebrow: "Sports · Playa del Carmen",
  subtitle: "What to play, dive and ride, the best months for each, and what works with children",
  hero: "/images/dest/tennis-lessons-hero.jpg",
  heroAlt: "Parents and children at an outdoor tennis lesson",
  published: "2026-12-14",
  updated: "2026-12-14",
  intro: [
    "Some people come to the Caribbean to lie down. If you get restless after a day on the sand, Playa del Carmen is a good base: there is a reef offshore, jungle behind the town, and courts and golf courses in between.",
    "The one rule for any sport here is to respect the heat. Play early or late, drink more water than you think you need, and keep midday for the shade.",
  ],
  sections: [
    {
      id: "glance",
      title: "Sports at a glance",
      blocks: [
        { table: {
          head: ["Sport", "Where", "Best time"],
          rows: [
            ["Snorkelling", "Cozumel, Akumal, cenotes", "All year"],
            ["Scuba diving", "Playa del Carmen, Cozumel, cenotes", "All year; bull sharks about November to March"],
            ["Tennis and padel", "Playa del Carmen and Playacar", "All year, early or late in the day"],
            ["Golf", "Playacar, Corasol, Mayakoba", "Cooler from November to April"],
            ["Kitesurfing", "Isla Blanca, north of Cancún", "Winter and spring are the safest bet"],
            ["Zip-lines and parasailing", "Playa del Carmen and the jungle", "All year, weather permitting"],
          ],
        } },
      ],
    },
    {
      id: "water",
      title: "Snorkelling and scuba diving",
      blocks: [
        { p: "The Mesoamerican Reef, the second-largest barrier reef system in the world, runs along this coast. For snorkelling you need no experience, only to be comfortable in the water. We run private trips to [Cozumel's reefs and El Cielo](/tours/cozumel-private-boat-snorkeling) and to [Akumal's sea turtles](/tours/akumal-sea-turtles-cenotes), both for ages 5 and up." },
        { p: "Divers come for Cozumel's walls, the light in the cenotes and, in winter, the bull sharks off Playa del Carmen. Shark season runs from about November to March, with the best sightings usually in December and January. This is a deep dive, about 25 to 30 metres, and not for beginners: one local operator asks for an Open Water certificate and at least 25 logged dives." },
        { p: "We don't run scuba dives ourselves. Choose a certified dive centre, and leave at least 18 hours between your last dive and your flight home." },
        { img: "/images/dest/snorkeling-hero.jpg", alt: "Snorkellers floating above a reef in clear water" },
      ],
    },
    {
      id: "racket",
      title: "Tennis and padel",
      blocks: [
        { p: "We can arrange private tennis lessons with a local instructor for 800 MXN per hour. [Send us a message](/contact) with your dates and level, and we will confirm the hours." },
        { p: "Padel is popular here too, with several clubs in town and in Playacar. Most rent courts by the hour, so ask about rackets when you book." },
      ],
    },
    {
      id: "golf",
      title: "Golf",
      blocks: [
        { list: [
          "El Camaleón at Mayakoba, north of town: designed by Greg Norman, it winds through jungle and mangroves and reaches the sea.",
          "Gran Coyote, in Corasol: an 18-hole, par-71 course designed by Nick Price, where the sea breeze makes you think.",
          "Hard Rock Golf Club, in Playacar: the closest course to the centre.",
        ] },
        { p: "Book ahead from December to April, and take the earliest tee time you can get." },
      ],
    },
    {
      id: "kite",
      title: "Kitesurfing",
      blocks: [
        { p: "The best-known spot is Isla Blanca, north of Cancún. It has a wide, shallow, flat lagoon that suits beginners, and there are schools on site. Guides disagree on the exact season, but wind is most dependable in winter and spring. It is a drive of well over an hour from Playa del Carmen, so make a day of it and check the forecast first." },
      ],
    },
    {
      id: "adrenaline",
      title: "Adrenaline: parasailing, jet skis and zip-lines",
      blocks: [
        { list: [
          "[Playa del Carmen Adrenaline Tour](/tours/playa-del-carmen-adrenaline-tour): parasailing, 30 minutes on a jet ski and a private catamaran snorkelling trip, with lunch. Parasailing is for adults only.",
          "[Jungle Adventure](/tours/jungle-adventure): four cenotes with zip-lines, kayaks and a rappel, for ages 6 and up.",
          "[Xplor](/parks/xplor) and [Xplor Fuego](/parks/xplor-fuego): zip-line circuits, amphibious vehicles and underground rafting, by day or by night. Ages 5 and up, with height limits. See our [park comparison](/blog/xcaret-vs-xel-ha-vs-xplor).",
        ] },
        { img: "/images/parks/parasailing.jpg", alt: "Two people parasailing under a red, white and blue canopy" },
      ],
    },
    {
      id: "free",
      title: "Free ways to stay active",
      blocks: [
        { p: "Run or walk along the beach at sunrise, before the heat and the crowds. Playacar, south of the ferry pier, is good for a long, quiet stretch at low tide. The city also has a public sports centre, the Unidad Deportiva, with courts and a running track; ask about access and hours before you go." },
      ],
    },
  ],
  faqs: [
    { q: "What sports can you do in Playa del Carmen?", a: "Snorkelling, scuba diving, tennis, padel, golf, parasailing, jet skiing, zip-lining and running are all available in or near town. Kitesurfing is best at Isla Blanca, north of Cancún." },
    { q: "Can I take tennis lessons in Playa del Carmen?", a: "Yes. We arrange private lessons with a local instructor for 800 MXN per hour. [Contact us](/contact) with your dates and level." },
    { q: "When is bull shark season in Playa del Carmen?", a: "About November to March, with the best sightings usually in December and January. It is a deep dive for certified, experienced divers." },
    { q: "Which activities are good for children?", a: "Snorkelling from age 5, our Jungle Adventure from age 6, and Xplor from age 5 with height limits. Parasailing with us is for adults only." },
    { q: "Where can you kitesurf near Playa del Carmen?", a: "Isla Blanca, north of Cancún, has a shallow, flat lagoon suited to beginners, with schools on site." },
  ],
  cta: {
    title: "Tell us how active you want to be",
    text: "We can build your week around it: a tennis lesson one morning, a reef the next, then zip-lines in the jungle.",
    buttons: [
      { label: "See our tours", href: "/tours" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
