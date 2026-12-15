import type { Article } from "./types";

/* Asked for by Maher 2026-12-15; he recommends Cobá. His points: Chichén Itzá
   is more famous but far, hot, crowded and dearer; Cobá is closer, cheaper,
   quiet, with bikes/tricycles, great cenotes, and Tulum on the way.
   Checked 2026-12-15: Nohoch Mul climb reopened 7 Dec 2025 (INAH bulletin 657);
   42 m, second on the peninsula after Calakmul; 2026 foreigner tickets about
   697 MXN (Chichén Itzá) and 210 MXN + 120 MXN community fee (Cobá).
   No tour prices here: they change in the admin. */

export const coba: Article = {
  slug: "chichen-itza-vs-coba",
  category: "Maya ruins",
  title: "Chichén Itzá or Cobá: Which Ruins Should You Visit?",
  metaTitle: "Chichén Itzá vs Cobá: Which Ruins to Visit from Playa del Carmen",
  description:
    "Chichén Itzá or Cobá? Distance, crowds, heat, ticket prices, climbing and cenotes compared by a tour operator in Playa del Carmen, and why we usually recommend Cobá.",
  excerpt:
    "One is a world wonder, the other is closer, calmer and cheaper. How the two compare, and why we usually send families to Cobá.",
  keywords: [
    "Chichen Itza vs Coba",
    "Chichen Itza or Coba",
    "Coba ruins from Playa del Carmen",
    "can you climb Coba pyramid",
    "Coba and Tulum in one day",
    "best Mayan ruins near Playa del Carmen",
  ],
  eyebrow: "Maya ruins · From Playa del Carmen",
  subtitle: "One is world famous, the other is closer, calmer and cheaper. An honest comparison",
  hero: "/images/dest/coba-hero.jpg",
  heroAlt: "The Nohoch Mul pyramid at Cobá rising above the jungle",
  published: "2026-12-15",
  updated: "2026-12-15",
  intro: [
    "In short: if seeing one of the New 7 Wonders of the World is your dream, go to Chichén Itzá. For almost everyone else, we recommend Cobá. It is closer to Playa del Carmen, much calmer, shadier and cheaper, and you explore it by bicycle or tricycle taxi through the jungle.",
    "We run private tours to both, so we have no reason to push you towards one. Here is how they compare.",
  ],
  sections: [
    {
      id: "compare",
      title: "Chichén Itzá and Cobá at a glance",
      blocks: [
        { table: {
          head: ["", "Chichén Itzá", "Cobá"],
          rows: [
            ["Known for", "One of the New 7 Wonders", "A tall pyramid in the jungle"],
            ["Drive from Playa del Carmen", "2.5 to 3 hours each way", "About 1.5 hours each way"],
            ["Crowds", "Very busy", "Usually calm"],
            ["Shade", "Little, mostly open ground", "Plenty, under the trees"],
            ["Getting around", "On foot", "Bike, tricycle taxi or on foot"],
            ["Climbing", "Not allowed", "Allowed again since December 2025"],
            ["Entrance for foreign visitors in 2026", "About 700 MXN", "About 330 MXN with the community fee"],
            ["Easy to pair with", "Valladolid and cenotes", "Cenotes and Tulum"],
          ],
        } },
        { p: "Ticket prices are for 2026 and can change. They apply if you go on your own." },
      ],
    },
    {
      id: "chichen-itza",
      title: "Chichén Itzá: the famous one",
      blocks: [
        { p: "Chichén Itzá deserves its fame. The pyramid of Kukulcán, also called El Castillo, is one of the most recognisable buildings in the world, and the ball court and the Temple of the Warriors are just as impressive. With a good guide, it is a memorable visit." },
        { img: "/images/dest/chichenitza-hero.jpg", alt: "Stone columns at Chichén Itzá with the pyramid of Kukulcán behind them" },
        { p: "What to know before you go:" },
        { list: [
          "It is far: 2.5 to 3 hours each way from Playa del Carmen, so expect a long day in the car.",
          "It is crowded. More than 2 million people visit each year, and many tour buses arrive late in the morning.",
          "It is hot. Much of the site is open ground with little shade.",
          "It costs more, both for the ticket and for the tour.",
          "You see the pyramid from the ground. Climbing it has been forbidden since 2008.",
        ] },
        { p: "If you choose it, leave as early as you can. Our [private Chichén Itzá tour](/tours/chichen-itza-valladolid) also stops in Valladolid and at two cenotes, and you choose the pickup time." },
      ],
    },
    {
      id: "coba",
      title: "Cobá: the one we recommend",
      blocks: [
        { p: "Cobá is a Maya city still surrounded by jungle. The ruins are spread out along old stone roads, so you ride between them under the trees. It feels like exploring, not queueing." },
        { h3: "Why we like it" },
        { list: [
          "The pyramid is taller. Nohoch Mul is about 42 metres high, the second-tallest on the Yucatán Peninsula after Calakmul. The pyramid at Chichén Itzá is about 30 metres.",
          "It is rarely crowded, especially if you arrive early.",
          "You can rent a bicycle, or sit in a tricycle taxi while a driver pedals. It is easy for children and grandparents, and most of the way is shaded.",
          "It is about half the drive of Chichén Itzá.",
          "It costs less, for the ticket and for the tour.",
          "Some of the most beautiful cenotes in the area are a few minutes away.",
        ] },
        { p: "To be fair to Chichén Itzá, its buildings are better restored and its carvings are clearer. Cobá is wilder, and some of its structures are still partly covered by the forest. For many of our guests, that is the charm." },
      ],
    },
    {
      id: "climb",
      title: "Can you climb the pyramid at Cobá?",
      blocks: [
        { p: "Yes. After several years closed, Nohoch Mul reopened to climbers in December 2025 with a new wooden staircase that protects the original stone. Only a small group can go up at a time, so you may wait a little." },
        { p: "The climb is steep and there is no shade on the way up. Wear closed shoes, carry water and go early. The climb can close because of rain or maintenance, so treat it as a bonus and not a promise. It is just as fine to stay below in the shade." },
      ],
    },
    {
      id: "cenotes",
      title: "The cenotes near Cobá",
      blocks: [
        { p: "After the ruins comes the best part on a hot day. Choo-Ha is a wide, shallow cave cenote with a ceiling full of stalactites. Tankach-Ha is deeper, with platforms for anyone who wants to jump. Both are underground, cool and very clear." },
        { img: "/images/tours/cobacenotes.jpg", alt: "Blue water and stalactites inside an underground cenote near Cobá" },
        { p: "Our [private Cobá tour](/tours/coba-ruins-cenotes) includes both cenotes, and the bikes or tricycle taxi inside the ruins." },
      ],
    },
    {
      id: "tulum",
      title: "Cobá and Tulum in one day",
      blocks: [
        { p: "This is the other big advantage of Cobá. The road from Playa del Carmen passes through Tulum, and Cobá is about 45 minutes further inland. That means you can see a jungle city and a city by the sea on the same day." },
        { p: "Go to Cobá first, while it is cool, swim in a cenote, then finish in Tulum. Check Tulum's last entry time, because the ruins close in the afternoon. We can plan it as a private day: tell us when you book and we will confirm the route and the price. If you would rather focus on the coast, see our [private Tulum tour](/tours/tulum-ruins-cenotes)." },
      ],
    },
    {
      id: "decide",
      title: "Which one should you choose?",
      blocks: [
        { list: [
          "You have always dreamed of seeing a world wonder: Chichén Itzá.",
          "You are travelling with young children or grandparents: Cobá. See also our guide to [travelling with kids](/blog/travelling-with-kids-riviera-maya).",
          "You do not like crowds or long drives: Cobá.",
          "You want to climb a pyramid: Cobá.",
          "You want ruins, a cenote and Tulum in one day: Cobá.",
          "You have a full week and love history: do both, with a beach day in between.",
        ] },
      ],
    },
  ],
  faqs: [
    { q: "Is Cobá worth visiting if I have already seen Chichén Itzá?", a: "Yes. They are very different. Chichén Itzá is open and restored, while Cobá is spread through the jungle and explored by bike or tricycle taxi." },
    { q: "Which is closer to Playa del Carmen, Chichén Itzá or Cobá?", a: "Cobá. It is about an hour and a half by road, compared with 2.5 to 3 hours for Chichén Itzá." },
    { q: "Which pyramid is taller, Cobá or Chichén Itzá?", a: "Cobá. Nohoch Mul is about 42 metres tall, and the pyramid of Kukulcán at Chichén Itzá is about 30 metres." },
    { q: "Can you still climb the pyramid at Cobá?", a: "Yes. It reopened in December 2025 with a new wooden staircase. Access can close for weather or maintenance, so it is never guaranteed." },
    { q: "How long do you need at Cobá?", a: "Allow 2 to 3 hours for the ruins. With the cenotes and the drive from Playa del Carmen, plan a full day." },
  ],
  cta: {
    title: "Ready to choose your ruins?",
    text: "Both tours are private, with pickup from your hotel or Airbnb and only your group. Tell us who is coming and we will suggest the right one.",
    buttons: [
      { label: "See the Cobá tour", href: "/tours/coba-ruins-cenotes" },
      { label: "See the Chichén Itzá tour", href: "/tours/chichen-itza-valladolid" },
    ],
  },
};
