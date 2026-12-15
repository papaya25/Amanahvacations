import type { Article } from "./types";

/* Researched at Maher's request. Deliberately left out: the Calle Corazón
   aquarium and the Frida Kahlo museum — could not confirm they are open. */

export const downtown: Article = {
  slug: "things-to-do-downtown-playa-del-carmen",
  category: "Things to do",
  title: "Things to Do in Downtown Playa del Carmen",
  metaTitle: "Things to Do in Downtown Playa del Carmen: Quinta Avenida, Parks & Evening Walks",
  description:
    "What to do in downtown Playa del Carmen and on Quinta Avenida: the Portal Maya, the Voladores, shopping, street food, the ferry to Cozumel and calm evenings for families, with a simple half-day plan.",
  excerpt:
    "Quinta Avenida, the Portal Maya, the flying Voladores and the best hour to walk it all: a simple plan for an afternoon and evening in town.",
  keywords: [
    "things to do downtown Playa del Carmen",
    "Quinta Avenida Playa del Carmen",
    "5th Avenue Playa del Carmen",
    "Portal Maya",
    "Parque Los Fundadores",
    "Playa del Carmen at night with kids",
  ],
  eyebrow: "Things to do · Playa del Carmen",
  subtitle: "An easy afternoon and evening on foot, from the sea to the lights of Quinta Avenida",
  hero: "/images/dest/quinta-hero.jpg",
  heroAlt: "An evening dance performance for a crowd on Quinta Avenida in Playa del Carmen",
  published: "2026-12-14",
  updated: "2026-12-14",
  intro: [
    "You don't need a car, a ticket or much of a plan to enjoy downtown Playa del Carmen. The centre is flat and easy to walk, the sea is always a block or two away, and the main street is closed to traffic.",
    "Come late in the afternoon. The heat drops, the performers come out, and the town is at its best between sunset and dinner.",
  ],
  sections: [
    {
      id: "quinta",
      title: "Walk Quinta Avenida",
      blocks: [
        { p: "Quinta Avenida, or 5th Avenue, is the pedestrian street that runs parallel to the beach. You will find craft shops, boutiques, cafés, ice cream and street performers along it. The blocks near the ferry are the busiest and most touristy; walk north and it becomes more relaxed." },
        { p: "Shop sellers will call out to you. A smile and \"no, gracias\" is enough. In souvenir shops without marked prices, you can bargain politely." },
        { p: "If you would like someone who lives here to show you around, we offer a private [Quinta Avenida guided walk](/destinations/quinta)." },
        { img: "/images/dest/quinta.jpg", alt: "Walking along Quinta Avenida under the evening lights" },
      ],
    },
    {
      id: "fundadores",
      title: "Parque Los Fundadores and the Portal Maya",
      blocks: [
        { p: "This small square by the sea is the heart of the town. Its landmark is the Portal Maya, a bronze arch about 15 metres high, made by the Mexican sculptor Arturo Tavárez, with the Caribbean framed behind it. It is the photo everyone takes home." },
        { p: "The square is also where you can often see the Voladores de Papantla. The performers climb a tall pole, then descend slowly, spinning upside down on ropes to the sound of a flute. The tradition comes from Veracruz and is recognised by UNESCO. There is no fixed timetable we can promise, but evenings are your best chance. They live from tips, so bring some coins." },
        { p: "Beside the square stands the small white church of Nuestra Señora del Carmen, named after the town's patron saint." },
      ],
    },
    {
      id: "eat",
      title: "Eat something local",
      blocks: [
        { p: "Try a marquesita from a street cart: a crisp rolled crêpe, usually filled with cheese and something sweet. For dinner, walk a few blocks inland from Quinta Avenida, where prices fall and more locals eat." },
        { p: "Our guide to [where to eat in Playa del Carmen](/blog/where-to-eat-playa-del-carmen) covers tacos, seafood and breakfast. For halal restaurants with addresses, see the [Muslim travel guide](/blog/muslim-guide-playa-del-carmen-cancun)." },
      ],
    },
    {
      id: "more",
      title: "More to do in the centre",
      blocks: [
        { list: [
          "Swim: the beach in front of Parque Los Fundadores is steps from the shops. For quieter sand, see our [beach guide](/blog/best-beaches-playa-del-carmen).",
          "Take the ferry to Cozumel: the pier is next to the square. If you would rather snorkel from your own boat, see our [private Cozumel tour](/tours/cozumel-private-boat-snorkeling).",
          "Have fun with photos: the 3D Museum of Wonders has giant 3D paintings you can pose inside, handy on a rainy day. Check its opening hours before you go.",
          "Browse the malls: Quinta Alegría, Calle Corazón and Paseo del Carmen have shops, cafés and air conditioning.",
        ] },
      ],
    },
    {
      id: "plan",
      title: "A simple half-day plan",
      blocks: [
        { table: {
          head: ["When", "What"],
          rows: [
            ["Late afternoon", "Start at Parque Los Fundadores: the Portal Maya, the church and the sea"],
            ["Sunset", "A walk on the beach, then watch for the Voladores"],
            ["Early evening", "Stroll north along Quinta Avenida, with a stop for ice cream or a marquesita"],
            ["Dinner", "A few blocks inland, or a [private dinner on the beach](/destinations/romantic-dinner)"],
          ],
        } },
      ],
    },
    {
      id: "families",
      title: "Evenings with children, and without the party",
      blocks: [
        { p: "Quinta Avenida works well with a stroller, and children enjoy the music and performers. The loud bars and nightclubs are concentrated around Calle 12. To keep the evening calm, go early or pass that corner and continue north." },
        { p: "As in any busy town, keep your phone and bag close, use cash machines inside banks, and agree the taxi fare before you get in." },
      ],
    },
  ],
  faqs: [
    { q: "What is Quinta Avenida in Playa del Carmen?", a: "It is the main pedestrian street, also called 5th Avenue. It runs parallel to the beach and is lined with shops, cafés, restaurants and street performers." },
    { q: "What is the best time to visit downtown Playa del Carmen?", a: "Late afternoon into the evening. It is cooler, the street performers are out and the shops are open." },
    { q: "Is downtown Playa del Carmen good for children?", a: "Yes. It is flat, pedestrian and stroller-friendly. Go early in the evening and avoid the nightclub area around Calle 12 later at night." },
    { q: "Where can I see the Voladores de Papantla?", a: "At Parque Los Fundadores, by the sea next to the ferry pier. They usually perform in the evening, but there is no guaranteed timetable." },
    { q: "How long do you need downtown?", a: "Half a day is enough: an afternoon by the sea, a walk along Quinta Avenida and dinner." },
  ],
  cta: {
    title: "See the town with someone who lives here",
    text: "Join us for a private walk along Quinta Avenida, or add a romantic dinner on the beach to finish the evening.",
    buttons: [
      { label: "See the Quinta Avenida walk", href: "/destinations/quinta" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
