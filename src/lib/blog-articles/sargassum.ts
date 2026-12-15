import type { Article } from "./types";

/* Maher (2026-12-14): article on sargassum, government action, and how Amanah
   finds better alternatives in high season (Bacalar, Sian Ka'an, cenotes,
   Cozumel, Isla Mujeres, Holbox). Figures from press reports of official
   statements, researched 2026-12-14 — always dated in the text. Sian Ka'an's
   beaches DO get sargassum; only its inland lagoons/canals are spared. */

export const sargassum: Article = {
  slug: "sargassum-riviera-maya",
  category: "Travel advice",
  title: "Sargassum in the Riviera Maya: What It Is, What Mexico Is Doing, and Where to Go Instead",
  metaTitle: "Sargassum in Playa del Carmen, Cancún & Tulum (2026): Season, Government Plan & Seaweed-Free Alternatives",
  description:
    "Sargassum seaweed in the Riviera Maya explained: when the season is, what Mexico's government and Navy are doing about it in 2026, how well it's working, and the seaweed-free places we take guests instead — Cozumel, Holbox, Isla Mujeres, Bacalar, cenotes.",
  excerpt:
    "What the seaweed is, when it arrives, what Mexico's government and Navy are doing about it — and the seaweed-free places we take our guests when the beaches are hit.",
  keywords: [
    "sargassum Playa del Carmen",
    "sargassum Cancun 2026",
    "sargassum season Riviera Maya",
    "sargassum free beaches Mexico",
    "seaweed Tulum",
    "Sheinbaum sargassum plan",
  ],
  eyebrow: "Travel advice · Riviera Maya",
  subtitle: "An honest guide to the seaweed — and how we keep your holiday beautiful anyway",
  hero: "/images/dest/islamujeres-hero.jpg",
  heroAlt: "A clear, seaweed-free Caribbean beach on Isla Mujeres",
  published: "2026-12-14",
  updated: "2026-12-14",
  intro: [
    "If you have searched for a holiday in Cancún, Playa del Carmen or Tulum, you have probably seen photos of brown seaweed on the sand. That is sargassum, and it is the question guests ask us most before booking a summer trip.",
    "Here is the honest picture: what it is, when it comes, what Mexico is doing about it — and why it does not have to spoil your trip. When the beaches are hit, we simply take you where the water is clear.",
  ],
  sections: [
    {
      id: "what",
      title: "What sargassum is, and why it arrives",
      blocks: [
        { p: "Sargassum is a floating brown seaweed that grows in a huge belt across the Atlantic Ocean. Currents carry it west into the Caribbean, and winds push it onto the eastern-facing beaches of Mexico's coast. It is not dangerous to touch at sea, but when large amounts pile up on the sand and rot, it smells and stains the water brown." },
        { p: "It has grown worse in recent years. Scientists at the University of South Florida measured a record of about 38 million tonnes in the Atlantic in May 2025, and 2026 was the second-largest year on record overall." },
      ],
    },
    {
      id: "season",
      title: "When is sargassum season?",
      blocks: [
        { p: "Sargassum usually arrives from around April and is heaviest from about May to August, easing off by October. Combined with the summer heat, that is why we advise couples and families to avoid June to September if they can." },
        { p: "Seasons are becoming less predictable. In 2026, seaweed started arriving in January. Mexico's environment ministry said about four times more reached Quintana Roo than in 2025, and about 138,000 tonnes had been collected from the coast by October 2026." },
        { p: "From about November to March, beaches are usually clear." },
      ],
    },
    {
      id: "government",
      title: "What Mexico's government is doing",
      blocks: [
        { p: "On 30 July 2026, President Claudia Sheinbaum announced a federal plan, led by the Mexican Navy (SEMAR), with one goal: to catch the sargassum at sea before it reaches the beaches. As reported at the time:" },
        { list: [
          "Total investment of about 2.6 billion pesos, starting with a first stage of about 769 million pesos.",
          "A target of collecting about 1,870 tonnes a day at sea in the first stage, rising to about 4,000 tonnes a day in 2027.",
          "New equipment: ocean-going and coastal sargassum-collecting ships, tugboats, and tens of kilometres of new floating barriers, with priority for Playa del Carmen, Cancún, Tulum, Puerto Morelos and Mahahual.",
          "An early-warning system, adding to the daily sargassum alerts the Navy already publishes.",
        ] },
        { p: "By July 2026 the Navy already had more than a dozen sargassum vessels and over 13 km of barriers at sea, with hundreds of Navy, state and municipal workers cleaning beaches every morning. The Quintana Roo state government, under Governor Mara Lezama, coordinates beach clean-up across the coast's municipalities and a daily beach-by-beach colour alert (from blue, no sargassum, to red, excessive)." },
      ],
    },
    {
      id: "working",
      title: "Is it working?",
      blocks: [
        { p: "Partly. Catching seaweed at sea is growing every year, and the Navy says only a small share of the sargassum in the region now reaches the coast. Hotel beaches and the main public beaches are cleaned early each morning, so on many days you would never know." },
        { p: "But the scale is enormous, and most seaweed is still removed from the beaches rather than at sea. Mexico's own environment ministry has said sargassum is becoming a year-round condition rather than a season. The new ships and barriers arriving in 2027 should help — but for now, the best strategy is to know where to go when it arrives." },
      ],
    },
    {
      id: "alternatives",
      title: "Where we take you instead",
      blocks: [
        { p: "This is where a local operator makes the difference. When sargassum is high, we change your plans to places it does not reach — so your holiday stays beautiful." },
        { list: [
          "[Cozumel](/tours/cozumel-private-boat-snorkeling): the island's west coast is sheltered and stays clear, with the best snorkelling in the region. (Its east side can be hit.)",
          "[Holbox](/tours/holbox-island) and [Isla Contoy](/tours/isla-contoy): in the north, where the Caribbean meets the Gulf, outside the main drift — consistently among the cleanest beaches in summer.",
          "[Isla Mujeres](/destinations/islamujeres): Playa Norte, on the north tip, usually stays clear.",
          "[Bacalar](/destinations/bacalar): a freshwater lagoon of seven shades of blue, with no connection to the open sea — so no sargassum.",
          "[Cenotes](/destinations/cenotes): inland freshwater pools in the jungle, untouched by the sea.",
          "[Sian Ka'an](/tours/sian-kaan): the reserve's inland lagoons and canals are calm and seaweed-free, even when its open beaches are not.",
        ] },
        { img: "/images/dest/bacalar.jpg", alt: "The seven-colour freshwater lagoon of Bacalar" },
        { p: "Planning a beach day near Playa del Carmen? Ask us the morning before: we check the daily alerts and will tell you honestly which beaches are clear." },
      ],
    },
    {
      id: "check",
      title: "How to check conditions yourself",
      blocks: [
        { list: [
          "The Quintana Roo daily sargassum alert (semáforo), published every day and shared by local news, rates each beach from blue (none) to red (excessive).",
          "The [University of South Florida Sargassum Watch](https://optics.marine.usf.edu/projects/SaWS/) publishes a monthly outlook for the whole Caribbean.",
          "[Sargassum Monitoring](https://sargassummonitoring.com/), an independent citizen network, posts daily maps and photos of the Riviera Maya.",
        ] },
      ],
    },
  ],
  faqs: [
    { q: "When is sargassum season in Playa del Carmen and Cancún?", a: "Usually from about April to October, heaviest from May to August. From about November to March, beaches are usually clear. Seasons are becoming less predictable — in 2026 it started in January." },
    { q: "Is there sargassum all year?", a: "Not usually on the beaches, but Mexico's environment ministry now describes it as an almost year-round condition at sea. Winter months are normally the clearest." },
    { q: "What is the Mexican government doing about sargassum?", a: "In July 2026 President Claudia Sheinbaum announced a Navy-led plan of about 2.6 billion pesos to catch sargassum at sea, with new collecting ships, tugboats and tens of kilometres of floating barriers, prioritising Playa del Carmen, Cancún and Tulum." },
    { q: "Which beaches have no sargassum?", a: "Cozumel's west coast, Holbox, Isla Contoy and Isla Mujeres' Playa Norte are usually clear. Bacalar lagoon and the cenotes are freshwater, so sargassum never reaches them." },
    { q: "Is sargassum dangerous?", a: "It is not dangerous to swim near at sea, but when large piles rot on the beach they smell and release gases, so it is best to avoid heavily affected beaches." },
  ],
  cta: {
    title: "Seaweed on the beach? We'll find you clear water",
    text: "Tell us your dates. If sargassum is high, we will plan your days around Cozumel, Holbox, Isla Mujeres, Bacalar and the cenotes.",
    buttons: [
      { label: "See our tours", href: "/tours" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
