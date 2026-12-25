import type { Article } from "./types";

/* Facts from Maher (2026-12-14): VIP = detail-oriented, everything luxury, the
   client doesn't need to do anything but enjoy, 24/7 concierge; signature
   experiences = private yacht, private chef, villas (Mareazul condos +
   villas; hotels booked on request, no contracts — Maher 2026-12-15). */

export const vip: Article = {
  slug: "vip-vacation-riviera-maya",
  category: "Luxury travel",
  title: "VIP Vacations in the Riviera Maya",
  metaTitle: "VIP & Luxury Vacations in the Riviera Maya: Private Yacht, Private Chef, Villas",
  description:
    "What a VIP vacation with Amanah Vacations in Playa del Carmen looks like: a private yacht, a private chef, luxury villas, a luxury SUV with driver, private tours and a 24/7 concierge — every detail handled so you only have to enjoy.",
  excerpt:
    "A private yacht, a private chef, a luxury villa and a concierge on call day and night — what a VIP trip with us looks like, and why you won't have to lift a finger.",
  keywords: [
    "VIP vacation Riviera Maya",
    "luxury vacation Playa del Carmen",
    "private yacht Playa del Carmen",
    "private chef Riviera Maya",
    "luxury villa Playa del Carmen",
    "concierge service Riviera Maya",
    "luxury SUV with driver Playa del Carmen",
    "luxury private tours Riviera Maya",
  ],
  eyebrow: "Luxury travel · Riviera Maya",
  subtitle: "Every detail handled, so the only thing left for you to do is enjoy",
  hero: "/images/luxe/vip-hero.jpg",
  heroAlt: "A luxury private villa with a pool in the Riviera Maya",
  published: "2026-12-14",
  updated: "2026-12-25",
  intro: [
    "A VIP vacation is not about a bigger room. It is about never having to think about anything: not the transfer, not the restaurant booking, not what time the boat leaves. You arrive, and everything simply works.",
    "That is how we run our VIP trips from Playa del Carmen. We are detail-oriented to the point of obsession, everything we arrange is luxury, and our concierge is on call 24/7 — so you do not have to do anything except enjoy the Riviera Maya with the people you love.",
  ],
  sections: [
    {
      id: "difference",
      title: "What makes our VIP service different",
      blocks: [
        { list: [
          "Detail-oriented: we plan the small things — the timing, the vehicle, the table, the drinks waiting for you — so nothing is left to chance.",
          "Luxury at every step: private vehicles, private boats, beautiful places to stay and private meals.",
          "Nothing for you to do: no queues, no tickets to print, no phone calls to make. We handle it.",
          "A 24/7 concierge: one team that knows your trip and answers at any hour, day or night.",
          "Fully private: no shared vans, no group tours, no strangers — just your family or your group.",
        ] },
      ],
    },
    {
      id: "signature",
      title: "Our signature experiences",
      blocks: [
        { h3: "A private yacht" },
        { p: "Your own yacht on the Caribbean — snorkelling the reefs, a day at Cozumel's clearest sandbars, or a sunset sail. The route and the hours are yours; pricing depends on the time and the tour you choose. See the [private yacht](/destinations/private-yacht)." },
        { img: "/images/dest/private-yacht-hero.jpg", alt: "A private yacht anchored in clear turquoise water" },
        { h3: "A private chef" },
        { p: "A chef who cooks for you at your villa — breakfast, lunch, dinner or a special celebration, with menus built around what you like. On request, the chef cooks with halal meat." },
        { h3: "Luxury villas and condos" },
        { p: "Our first suggestion is a [Mareazul beachfront condo](/blog/hotel-vs-airbnb-playa-del-carmen) in Playa del Carmen or a private villa: your own space, your own kitchen and your own pace, with no alcohol in your home if you prefer. If you would rather stay in a hotel, we book it for you." },
        { h3: "Private tours, at your pace" },
        { p: "Chichén Itzá, Tulum, Cobá, cenotes, Holbox, Cozumel or the Xcaret parks — every [tour](/tours) is private, with pickup from your door and a schedule built around you." },
        { h3: "A luxury SUV with a private driver" },
        { p: "For VIP guests we arrange a luxury SUV with a private driver, only for your group. Your driver meets you inside Cancún airport and takes you straight to your villa, and the same service can cover your tours, dinners and evenings out. You choose the vehicle:" },
        { list: [
          "Cadillac Escalade: the most luxurious choice, for guests who want to arrive in style.",
          "Chevrolet Suburban: a full-size SUV with plenty of room for a family and its luggage.",
          "Ford Explorer: a comfortable, smaller SUV for a couple or a small family.",
        ] },
        { gallery: [
          { img: "/images/suv/escalade.jpg", name: "Cadillac Escalade", credit: "[Kevauto](https://commons.wikimedia.org/wiki/File:2021_Cadillac_Escalade_Premium_Luxury,_front_3.7.22.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)" },
          { img: "/images/suv/suburban.jpg", name: "Chevrolet Suburban", credit: "[RL GNZLZ](https://commons.wikimedia.org/wiki/File:Chevrolet_Suburban_Z71_2022.jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)" },
          { img: "/images/suv/explorer.jpg", name: "Ford Explorer", credit: "[OWS Photography](https://commons.wikimedia.org/wiki/File:Ford_Explorer_ST_%28U625%29_Washington_DC_Metro_Area,_USA_%282%29.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)" },
        ] },
        { p: "Photos show the models; the color and year of your vehicle may differ. Tell us your dates, your group size and how much luggage you have, and we confirm the right vehicle and its price. If you only need a simple ride from the airport, see our [private airport transfers](/airport-transfers)." },
      ],
    },
    {
      id: "who",
      title: "Who our VIP trips are for",
      blocks: [
        { p: "Families who want space and privacy, couples celebrating something special, and groups of friends who want everything arranged. Our trips are calm and conservative — no party atmosphere and no big groups — which is why families of every background travel with us. Muslim families can also ask for halal food and prayer arrangements; see our [halal-friendly travel](/halal) page." },
      ],
    },
  ],
  faqs: [
    { q: "What is included in a VIP vacation?", a: "It is built around you: typically a luxury SUV with a private driver, a luxury villa or condo, private tours, a private yacht day, a private chef and our 24/7 concierge. You choose what you want; we arrange every detail." },
    { q: "Is your concierge really available 24/7?", a: "Yes. Our concierge team can be reached day and night throughout your trip." },
    { q: "Can you arrange a Cadillac Escalade or a Suburban with a driver?", a: "Yes. VIP guests can ask for a Cadillac Escalade, a Chevrolet Suburban or a Ford Explorer with a private driver, for airport transfers, tours and evenings out. The price depends on the vehicle, the route and the hours, so we confirm it with your dates." },
    { q: "Can a private chef cook halal?", a: "Yes. On request, your private chef cooks with halal meat." },
    { q: "Do you book hotels for VIP guests?", a: "Yes. Tell us which hotel you like, or ask us to suggest one, and we book it with the rest of your trip. Many guests prefer a Mareazul condo or a private villa, which give you more space and privacy." },
    { q: "How much does a VIP trip cost?", a: "Every VIP trip is tailored, so the price depends on your dates, group size and the experiences you choose. [Tell us about your trip](/vip) and we will send you a personal proposal." },
  ],
  cta: {
    title: "Plan your VIP trip",
    text: "Tell us your dates, your group and what you dream of — we will design every detail and send you a personal proposal.",
    buttons: [
      { label: "Request a VIP experience", href: "/vip" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
