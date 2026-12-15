import type { Article } from "./types";

/* Researched for Maher at his request: Xcaret blog (2024), Riviera Maya News
   (July 2026 — Punta Esmeralda road works), hotel/beach guides. Fees, toilets
   and works change, so the text avoids promising them. */

export const beaches: Article = {
  slug: "best-beaches-playa-del-carmen",
  category: "Beaches",
  title: "The Best Beaches in Playa del Carmen",
  metaTitle: "Best Beaches in Playa del Carmen: Family, Quiet & Public Beaches Compared",
  description:
    "Which Playa del Carmen beach is right for you? Punta Esmeralda for small children, Playacar for quiet, Mamitas for beach clubs, plus Playa 88, Playa 72, Xpu-Há and Akumal, with tips on access, shade and sargassum.",
  excerpt:
    "Calm water for little ones, a quiet stretch to walk, or a beach club with music: which beach suits whom, and what to bring.",
  keywords: [
    "best beaches Playa del Carmen",
    "Punta Esmeralda Playa del Carmen",
    "Playacar beach access",
    "Mamitas beach",
    "quiet beach Playa del Carmen",
    "family beach Playa del Carmen",
  ],
  eyebrow: "Beaches · Playa del Carmen",
  subtitle: "Where to go with children, where to find quiet, and which beach to skip if you don't like loud music",
  hero: "/images/hero-beaches.jpg",
  heroAlt: "A shaded cabana on white sand facing the turquoise Caribbean",
  published: "2026-12-14",
  updated: "2026-12-14",
  intro: [
    "Playa del Carmen's beaches run for kilometres in front of the town, and they change character every few blocks. One has children paddling in a freshwater pool, the next has a DJ at midday.",
    "Beaches in Mexico are public, so you can walk and swim along the shore even in front of a hotel. The loungers, umbrellas and showers usually belong to hotels or beach clubs, and those you pay for. Here is how to choose.",
  ],
  sections: [
    {
      id: "compare",
      title: "Which beach suits you?",
      blocks: [
        { table: {
          head: ["Beach", "Best for", "Good to know"],
          rows: [
            ["Punta Esmeralda", "Babies and young children", "Shallow freshwater pool; busy at weekends"],
            ["Playacar", "Quiet walks", "Narrow at high tide; no shops nearby"],
            ["Playa 88", "A calmer day in town", "North of the centre; few services"],
            ["Playa 72", "Dog owners, volleyball", "Dogs allowed; almost no shade"],
            ["Fundadores", "A quick swim downtown", "Central and crowded"],
            ["Mamitas", "Beach clubs and music", "Party atmosphere"],
          ],
        } },
      ],
    },
    {
      id: "families",
      title: "Best for families: Punta Esmeralda",
      blocks: [
        { p: "Punta Esmeralda is at the north end of town, in the Colosio neighbourhood. A cenote comes up beside the beach and forms a shallow freshwater pool on the sand before it runs into the sea, which is why local families love it. Small children can splash there without facing waves." },
        { p: "Go early, especially on Sundays: the shaded spots fill fast. Bring your own food, water and an umbrella, as there are few shops nearby. Glass bottles are not allowed." },
        { p: "The city began rebuilding the access road in July 2026, so the entrance and parking may be different from older descriptions. Ask us before you go." },
      ],
    },
    {
      id: "quiet",
      title: "Best for quiet: Playacar and Playa 88",
      blocks: [
        { h3: "Playacar" },
        { p: "Playacar is the long beach south of the Cozumel ferry pier. It is calmer than the centre, and the further you walk from the pier, the fewer people you meet. You can reach it on foot from the pier area. The beach is narrow in places and can almost disappear at high tide, so check the tide before planning a long walk." },
        { h3: "Playa 88" },
        { p: "At the end of Calle 88, north of the centre, this beach is more local and less busy than the ones downtown. Bring shade, water and snacks." },
      ],
    },
    {
      id: "lively",
      title: "Central and lively: Fundadores and Mamitas",
      blocks: [
        { p: "The beach in front of Parque Los Fundadores is the easiest to reach: steps from Quinta Avenida, with restaurants and shops behind you. It is good for a quick swim, less so for a peaceful day." },
        { p: "Mamitas, roughly between Calle 28 and Calle 38, is the beach-club stretch. Expect music, alcohol and a young crowd, often from midday. If you are travelling with children or want a calm, modest setting, choose Playacar or Punta Esmeralda instead." },
        { p: "Travelling with a dog? Playa 72, at the end of Calle 72, is known as the dog beach." },
      ],
    },
    {
      id: "daytrips",
      title: "Worth the drive: Xpu-Há, Akumal and the islands",
      blocks: [
        { list: [
          "Xpu-Há, south of Playa del Carmen: a wide bay with pale sand and gentle water. Most people enter through a beach club, which may charge.",
          "Akumal: a sheltered bay where sea turtles feed. Our private [Akumal sea turtles and cenotes tour](/tours/akumal-sea-turtles-cenotes) is for ages 5 and up.",
          "[Cozumel](/tours/cozumel-private-boat-snorkeling): reefs and the shallow sandbars of El Cielo, reached by private boat.",
          "[Isla Mujeres](/destinations/islamujeres): Playa Norte, with shallow, clear water.",
          "[Holbox](/tours/holbox-island): sandbars, birds and sand streets, as a long day trip.",
        ] },
        { img: "/images/dest/islamujeres-hero.jpg", alt: "White sand and calm turquoise water on Isla Mujeres" },
      ],
    },
    {
      id: "sargassum",
      title: "Check for sargassum first",
      blocks: [
        { p: "Seaweed can change a beach from one day to the next, mostly between April and October. A beach that was clear yesterday may not be today. Our [sargassum guide](/blog/sargassum-riviera-maya) explains the season, the daily alerts and where the water usually stays clear." },
      ],
    },
    {
      id: "bring",
      title: "What to bring",
      blocks: [
        { list: [
          "An umbrella or a light tent: natural shade is limited on most beaches.",
          "Drinking water and snacks, especially for Punta Esmeralda, Playacar and Playa 88.",
          "Sun protection. Long-sleeved swimwear protects you and the reef better than cream alone.",
          "Cash in pesos for parking, toilets or loungers.",
        ] },
        { p: "Burkinis and modest swimwear are fine on every beach here. With small children, see also our guide to [travelling with toddlers and kids](/blog/travelling-with-kids-riviera-maya)." },
      ],
    },
  ],
  faqs: [
    { q: "What is the best beach in Playa del Carmen for families?", a: "Punta Esmeralda, at the north end of town. Its shallow freshwater pool beside the sea is ideal for babies and small children. Go early at weekends." },
    { q: "Are the beaches in Playa del Carmen public?", a: "Yes. Beaches in Mexico are public, including the sand in front of hotels. Loungers, umbrellas and other services belong to hotels or beach clubs and usually cost money." },
    { q: "Which beach is quiet?", a: "Playacar, south of the Cozumel ferry pier, gets quieter the further you walk. Playa 88, north of the centre, is also calmer than the downtown beaches." },
    { q: "Which beach should I avoid if I don't want a party?", a: "Mamitas. It is the beach-club area, with loud music and alcohol, often from midday." },
    { q: "Can I wear a burkini on the beach?", a: "Yes. Burkinis and modest swimwear are fine on every beach in Playa del Carmen." },
  ],
  cta: {
    title: "Want the sea without the crowds?",
    text: "We take families and couples to Cozumel, Akumal and Holbox on private tours, with pickup from your door.",
    buttons: [
      { label: "See our tours", href: "/tours" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
