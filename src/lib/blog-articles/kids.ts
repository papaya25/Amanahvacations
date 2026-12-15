import type { Article } from "./types";

/* Maher (2026-12-14): minimum ages — Akumal 5, Cozumel 5, cenotes 3, Sian Ka'an 7,
   Jungle Adventure 6, parasailing adults only, family package depends on its
   activities. Good for 0–2: Xcaret, Cobá, some cenotes, downtown Playa, monkey
   sanctuary. Car seats: yes. Strollers at the sites: yes. Practical facts
   (hospitals, beaches, CDC water/dengue) from research checked 2026-12-14. */

export const kids: Article = {
  slug: "travelling-with-kids-riviera-maya",
  category: "Families",
  title: "Travelling with Toddlers and Kids in the Riviera Maya",
  metaTitle: "Playa del Carmen with Kids & Toddlers: Best Tours by Age, Beaches, Car Seats & Tips",
  description:
    "Travelling to Playa del Carmen and the Riviera Maya with a baby, toddler or young kids? Which tours suit which ages, the best calm beaches, car seats and strollers, hospitals, and the practical tips we give every family.",
  excerpt:
    "Which tours suit which ages, the calmest beaches for little ones, car seats and strollers, and the practical tips we give every family before they land.",
  keywords: [
    "Playa del Carmen with toddlers",
    "Riviera Maya with kids",
    "tours for kids Playa del Carmen",
    "Cancun with a baby",
    "car seat airport transfer Cancun",
    "family friendly tours Riviera Maya",
  ],
  eyebrow: "Families · Riviera Maya",
  subtitle: "Which tours suit which ages, and everything parents ask us before they land",
  hero: "/images/pkg/family.jpg",
  heroAlt: "A family enjoying a private day out in the Riviera Maya",
  published: "2026-12-14",
  updated: "2026-12-14",
  intro: [
    "The Riviera Maya is one of the easiest places in the world to travel with children: short drives, warm calm sea, and a culture that adores kids. It is also a place where a few wrong choices — a long bus day, a boat too rough for a toddler, a tour with a minimum age you did not know about — can make a holiday harder than it needs to be.",
    "We plan private family trips from Playa del Carmen every week. This guide is what we tell parents: which tours suit which ages, what works with a baby, and the practical things that make the trip easy.",
  ],
  sections: [
    {
      id: "ages",
      title: "Which tours suit which ages",
      blocks: [
        { p: "These are the minimum ages for our tours. Below them, the activity is either not allowed or not safe for small children." },
        { table: {
          head: ["Tour", "Minimum age"],
          rows: [
            ["[Ruta de Cenotes](/tours/ruta-de-cenotes) and cenote visits", "3 years"],
            ["[Akumal sea turtles & cenotes](/tours/akumal-sea-turtles-cenotes)", "5 years"],
            ["[Cozumel private boat snorkeling](/tours/cozumel-private-boat-snorkeling)", "5 years"],
            ["[Jungle Adventure](/tours/jungle-adventure) (zip-lines, rappel)", "6 years"],
            ["[Sian Ka'an](/tours/sian-kaan)", "7 years"],
            ["Parasailing ([Adrenaline tour](/tours))", "Adults only"],
            ["[Xplor and Xplor Fuego](/blog/xcaret-vs-xel-ha-vs-xplor)", "5 years, with height limits"],
          ],
        } },
        { p: "Our [Family Tour package](/packages/family-tour) combines several activities, so the minimum age depends on which ones are in your week — tell us your children's ages and we will build it around them." },
      ],
    },
    {
      id: "babies",
      title: "The best days out with a baby or toddler (0–2)",
      blocks: [
        { p: "Babies and toddlers are welcome on many of our days out. These are the ones that work best:" },
        { list: [
          "[Xcaret](/parks/xcaret-plus): something for every age, a children's area, strollers for rent, and under-5s enter free.",
          "[Cobá ruins](/tours/coba-ruins-cenotes): flat jungle paths in the shade, with bicycle taxis at the entrance for tired legs. Some paths are packed dirt, so a sturdy stroller or a baby carrier works best.",
          "[Akumal Monkey Sanctuary](/parks/akumal-monkey-sanctuary): a gentle, shaded visit with rescued monkeys that small children love.",
          "Downtown Playa del Carmen: the pedestrian Quinta Avenida, ice cream, street musicians and evening walks by the sea.",
          "Some cenotes: the shallow, sandy cenote pool at Punta Esmeralda beach in Playa del Carmen is knee-deep and perfect for little ones.",
        ] },
        { p: "Strollers can go on our tours and to the sites, and we provide car seats in our vans — just tell us your children's ages when you book." },
      ],
    },
    {
      id: "beaches",
      title: "Calm beaches for little ones",
      blocks: [
        { list: [
          "Punta Esmeralda (Playa del Carmen): calm, shallow water, a freshwater cenote pool and a playground. Busy with local families at weekends; bring shade.",
          "Akumal: a shallow, sheltered bay with almost no current — and you may spot a sea turtle. Go early.",
          "Xpu-Há: calm and shallow, so children can walk out a long way, with beach clubs for shade.",
        ] },
        { p: "From about June to September, sargassum seaweed can reach some beaches. Read our [sargassum guide](/blog/sargassum-riviera-maya) for where to go when it does, and our [beach guide](/blog/best-beaches-playa-del-carmen) to compare them all." },
      ],
    },
    {
      id: "practical",
      title: "Practical tips we give every family",
      blocks: [
        { h3: "Car seats and transfers" },
        { p: "We provide car seats and boosters on our [private airport transfers](/airport-transfers) and tours. Tell us each child's age so the right seats are installed before you land." },
        { h3: "Water" },
        { p: "Tap water in Mexico is not safe to drink. Use bottled water for drinking, brushing teeth and mixing baby formula." },
        { h3: "Mosquitoes and sun" },
        { p: "Mosquitoes can carry dengue all year in Mexico, so pack a children's repellent and light long sleeves for the evening. The sun is strong: hats, shade, plenty of water and biodegradable sunscreen (required at cenotes and parks)." },
        { h3: "Diapers, formula and supplies" },
        { p: "Playa del Carmen has large supermarkets — Walmart, Mega Soriana and Chedraui — that sell diapers, wipes and formula, though your usual brand may not be there. Bring a few days' supply of anything specific." },
        { h3: "Doctors and hospitals" },
        { p: "Playa del Carmen has private hospitals with 24-hour emergency care: Hospiten Riviera Maya (which lists paediatrics), Costamed and Amerimed. Travel insurance that covers the children is worth having." },
      ],
    },
  ],
  faqs: [
    { q: "Is Playa del Carmen good for toddlers?", a: "Yes. Calm beaches like Punta Esmeralda, the pedestrian Quinta Avenida, short drives and toddler-friendly days out such as Xcaret, Cobá and the Akumal Monkey Sanctuary make it one of the easiest places in the Riviera Maya with small children." },
    { q: "Do you provide car seats?", a: "Yes. We provide car seats and boosters on our private transfers and tours — tell us each child's age when you book." },
    { q: "Can we bring a stroller on tours?", a: "Yes, strollers can come on our tours and to the sites. At Cobá some paths are packed dirt, so a sturdy stroller or a baby carrier is easiest." },
    { q: "What is the minimum age for cenotes?", a: "Our cenote tours are for children 3 and up. For babies, the shallow cenote pool at Punta Esmeralda beach in Playa del Carmen is a lovely alternative." },
    { q: "What is the minimum age for snorkeling with turtles in Akumal?", a: "5 years old. Cozumel snorkeling is also 5 and up." },
    { q: "Can we drink the tap water?", a: "No. Use bottled water for drinking and for mixing baby formula." },
  ],
  cta: {
    title: "Plan a family trip that fits your kids",
    text: "Tell us your children's ages and we will build a private week around them — with car seats in every van.",
    buttons: [
      { label: "See the Family Tour", href: "/packages/family-tour" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
