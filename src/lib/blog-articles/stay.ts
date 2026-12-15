import type { Article } from "./types";

/* Asked for by Maher 2026-12-15: hotel vs Airbnb, with Mareazul as our pick.
   Mareazul facts come from the TutCasa listings (14 condos). Keep honest:
   only ground-floor condos have a private pool (Maher), the resort has its own restaurant/bar,
   and TutCasa is our partner (disclosed in the text). */

export const stay: Article = {
  slug: "hotel-vs-airbnb-playa-del-carmen",
  category: "Where to stay",
  title: "Hotel or Airbnb in Playa del Carmen: Which Is Better?",
  metaTitle: "Hotel vs Airbnb in Playa del Carmen: Pros, Cons & Our Pick for Families",
  description:
    "Hotel, all-inclusive resort or Airbnb in Playa del Carmen? An honest look at the pros and cons of each, the hidden costs to check, and why we suggest a Mareazul beachfront condo to our own guests.",
  excerpt:
    "The honest pros and cons of hotels, all-inclusives and Airbnbs, the costs people forget, and the beachfront condo we suggest to our own guests.",
  keywords: [
    "hotel vs airbnb Playa del Carmen",
    "where to stay in Playa del Carmen",
    "best place to stay Playa del Carmen families",
    "Mareazul Playa del Carmen",
    "beachfront condo Playa del Carmen",
    "all inclusive or airbnb Playa del Carmen",
  ],
  eyebrow: "Where to stay · Playa del Carmen",
  subtitle: "The pros and cons of each, the costs people forget, and the place we suggest to our own guests",
  hero: "/images/stays/mareazul-aerial.jpg",
  heroAlt: "Aerial view of the Mareazul condos in Playa del Carmen, with a long pool and gardens leading to the sea",
  published: "2026-12-15",
  updated: "2026-12-15",
  intro: [
    "In short: choose a hotel for a short trip when you want everything done for you. Choose an apartment or condo if you are a family or a group, or staying more than a few nights. You get more space, a kitchen and more privacy.",
    "There is also a middle way, and it is the one we suggest most often: a private condo inside a beachfront resort. Here is how the options compare, including the drawbacks.",
  ],
  sections: [
    {
      id: "compare",
      title: "Hotel or Airbnb at a glance",
      blocks: [
        { table: {
          head: ["", "Hotel", "Airbnb or condo"],
          rows: [
            ["Space", "Usually one room", "A whole home"],
            ["Kitchen", "Rarely", "Usually"],
            ["Beach and pool", "Often on site", "Depends on the building"],
            ["Daily service", "Cleaning, reception, restaurants", "Usually none"],
            ["Privacy", "Shared spaces", "High"],
            ["Best for", "Couples, short stays", "Families, groups, longer stays"],
          ],
        } },
      ],
    },
    {
      id: "hotel",
      title: "Staying in a hotel: pros and cons",
      blocks: [
        { h3: "Pros" },
        { list: [
          "Everything is done for you: cleaning, breakfast, and reception if something goes wrong.",
          "An all-inclusive makes the food budget predictable and gives children plenty to do.",
          "Cancelling is often easier, depending on the rate you book.",
        ] },
        { h3: "Cons" },
        { list: [
          "Less space. A family of five or more often needs two rooms, so you pay twice.",
          "No real kitchen, which is hard with a baby, an allergy or a special diet.",
          "Many large resorts have bars, music and evening shows. If you want a calm or alcohol-free holiday, that is difficult to avoid.",
          "With an all-inclusive, every day you spend exploring is a day of meals you paid for and did not eat.",
        ] },
      ],
    },
    {
      id: "airbnb",
      title: "Staying in an Airbnb: pros and cons",
      blocks: [
        { h3: "Pros" },
        { list: [
          "Separate bedrooms and a living room, so children can sleep while adults stay up.",
          "Your own kitchen: breakfast when you like, and food you trust.",
          "Often better value for a group, because one price covers everyone.",
        ] },
        { h3: "Cons" },
        { list: [
          "Quality varies. Photos can flatter, and the host may be slow to answer.",
          "Cleaning and service fees can make a cheap night expensive, especially on a short stay.",
          "Noise: apartments near Quinta Avenida and Calle 12 can be loud until late.",
          "You may have to solve problems yourself, such as a lost key or a broken air conditioner.",
          "Many are a walk or a taxi ride from the beach.",
        ] },
      ],
    },
    {
      id: "costs",
      title: "What to check before you book",
      blocks: [
        { list: [
          "The full price for the whole stay, with taxes, cleaning and service fees. Never compare the nightly rate alone.",
          "The exact location on a map, and what is next door: a bar, a nightclub or a building site.",
          "Recent reviews that mention noise, water pressure and air conditioning.",
          "Whether electricity is included. Some apartments charge for it on longer stays.",
          "The deposit, the minimum stay and the cancellation rules.",
          "Stairs, if you are bringing a stroller or grandparents.",
        ] },
      ],
    },
    {
      id: "mareazul",
      title: "Our pick: a Mareazul beachfront condo",
      blocks: [
        { p: "Mareazul is a gated beachfront community about 3 km north of the centre of Playa del Carmen, roughly 10 minutes by car. You have your own condo, with the pools, gardens and beach of a resort around you. It is the place we suggest first to our guests, for these reasons:" },
        { list: [
          "Space for the family: most of the condos have 2 bedrooms and sleep 6 to 8. A few have 4 bedrooms, for larger groups.",
          "A full kitchen, plus a washer and dryer in many condos. Cook what you like, with food you trust.",
          "Direct beach access: about 100 metres through the gardens, with no road to cross.",
          "A large infinity pool for everyone. Ground-floor condos have their own small private pool as well.",
          "A secure, gated community with paths where children can walk safely.",
          "Tennis and pickleball courts, a fitness centre, a restaurant by the beach and a small shop on site. Some services cost extra.",
          "Quieter than downtown, yet close enough to go out for dinner on Quinta Avenida.",
        ] },
        { img: "/images/stays/mareazul-terrace.jpg", alt: "A Mareazul condo terrace with a dining table and hammock beside a private pool" },
        { p: "What to know before you choose it: you will want a car or a taxi to go downtown, the minimum stay is usually 3 nights, and there is no buffet or daily hotel service. Private pools are small and can be seen by neighbours." },
        { p: "For families who avoid alcohol, we make sure there is none in your condo, and we can supply halal meat for your kitchen. The resort's restaurant and bar are separate from the condos, so you only go if you want to." },
        { img: "/images/stays/mareazul-living.jpg", alt: "Bright living and dining room inside a Mareazul condo" },
        { p: "To be open with you: these condos are managed by our partner, TutCasa. We recommend them because we know them and can help you directly if anything goes wrong. You can [add a condo to your package](/packages) and see live prices for your dates." },
      ],
    },
    {
      id: "hotel-booking",
      title: "Prefer a hotel? We can book it for you",
      blocks: [
        { p: "If a hotel suits you better, tell us your dates, budget and what matters to you, and we will book it along with your tours and transfers. We have no contract with any hotel, so we have no reason to push one over another. For the top end, our [VIP page](/vip) lists some of the finest resorts in the area." },
      ],
    },
    {
      id: "decide",
      title: "Which one should you choose?",
      blocks: [
        { list: [
          "A couple for two to four nights: a small hotel near the beach. See our [honeymoon guide](/blog/honeymoon-riviera-maya).",
          "A family with young children: a condo with a kitchen and a pool, such as Mareazul. See [travelling with kids](/blog/travelling-with-kids-riviera-maya).",
          "Two families or a large group: a 4-bedroom condo or a private villa.",
          "A family that avoids alcohol or needs halal food: a condo with your own kitchen. See the [Muslim travel guide](/blog/muslim-guide-playa-del-carmen-cancun).",
          "You never want to cook or plan: an all-inclusive hotel.",
        ] },
      ],
    },
  ],
  faqs: [
    { q: "Is it better to stay in a hotel or an Airbnb in Playa del Carmen?", a: "For a short trip as a couple, a hotel is easier. For families, groups and stays of more than a few nights, an apartment or condo gives you more space, a kitchen and often better value." },
    { q: "Where is the best place to stay in Playa del Carmen with a family?", a: "We suggest Mareazul, a gated beachfront community about 3 km north of the centre. Most condos have 2 bedrooms, a full kitchen and access to the pools and the beach." },
    { q: "Is Mareazul on the beach?", a: "Yes. Mareazul is a beachfront community, and the beach is about a 100-metre walk through the gardens." },
    { q: "Do all Mareazul condos have a private pool?", a: "Only the ground-floor condos have one. Every guest can use the large shared infinity pool. Tell us if a private pool matters to you and we will suggest the right condo." },
    { q: "Can Amanah Vacations book a hotel for me?", a: "Yes. Tell us your dates, budget and preferences and we will book the hotel with your tours and transfers." },
  ],
  cta: {
    title: "Not sure where to stay?",
    text: "Tell us your dates, your group and your budget, and we will suggest the right place: a Mareazul condo, a villa or a hotel.",
    buttons: [
      { label: "See packages and condos", href: "/packages" },
      { label: "Ask us", href: "/contact" },
    ],
  },
};
