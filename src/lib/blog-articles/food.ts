import type { Article } from "./types";

/* Maher asked for a food guide (halal, tacos, seafood, romantic, breakfast,
   cheap eats, dishes) and said to research it. Places below were confirmed by
   research on 2026-12-14 (MICHELIN Guide, AFAR, Fodor's, Frommer's, OpenTable);
   halal places live in the Muslim guide — link there, don't duplicate. */

export const food: Article = {
  slug: "where-to-eat-playa-del-carmen",
  category: "Food",
  title: "Where to Eat in Playa del Carmen",
  metaTitle: "Where to Eat in Playa del Carmen: Tacos, Seafood, Halal, Breakfast & Romantic Dinners",
  description:
    "A local's food guide to Playa del Carmen: the best tacos, seafood and ceviche, a romantic dinner in a cave, breakfast spots, halal and kosher restaurants, and the Yucatecan dishes you should try.",
  excerpt:
    "Tacos, ceviche, a dinner inside a cave, the best breakfast in town, halal and kosher options — and the Yucatecan dishes to try while you're here.",
  keywords: [
    "where to eat Playa del Carmen",
    "best tacos Playa del Carmen",
    "seafood Playa del Carmen",
    "halal food Playa del Carmen",
    "romantic dinner Playa del Carmen",
    "Yucatan food to try",
  ],
  eyebrow: "Food · Playa del Carmen",
  subtitle: "Where we send our guests to eat — from street tacos to a dinner inside a cave",
  hero: "/images/hero-dining.jpg",
  heroAlt: "A table set for dinner by the sea in Playa del Carmen",
  published: "2026-12-14",
  updated: "2026-12-14",
  intro: [
    "Playa del Carmen is a small town with a big appetite. Within a few blocks of Quinta Avenida you can eat Michelin-listed street tacos, fresh ceviche, Lebanese falafel, kosher steak and Yucatecan dishes you will not find anywhere else in Mexico.",
    "These are the places we recommend to our guests — and, because so many of the families we host eat halal, where to find halal food too.",
  ],
  sections: [
    {
      id: "halal",
      title: "Halal and kosher food",
      blocks: [
        { p: "Playa del Carmen has the best halal food on the Riviera Maya: Muslim-owned restaurants such as French Kebab and Ar Rayan, which serve only halal, a halal meat supplier, and several other halal restaurants. There are also kosher restaurants and a fully vegetarian falafel kitchen." },
        { p: "We list them one by one, with addresses, in our [Muslim travel guide to Playa del Carmen & Cancún](/blog/muslim-guide-playa-del-carmen-cancun#food)." },
      ],
    },
    {
      id: "tacos",
      title: "Tacos",
      blocks: [
        { places: [
          { name: "El Fogón", address: "Av. Constituyentes, Gonzalo Guerrero", desc: "Playa's most famous taquería, listed in the MICHELIN Guide. Go for the tacos al pastor carved straight from the spit. Busy, cheap and loved by locals. Note: al pastor is pork — ask for chicken (pollo) or beef (bistec) if you don't eat pork." },
        ] },
      ],
    },
    {
      id: "seafood",
      title: "Seafood and ceviche",
      blocks: [
        { places: [
          { name: "Los Aguachiles", address: "Calle 34 Norte & 25 Avenida", desc: "A lively seafood spot famous for aguachile — shrimp in a fiery lime-and-chile broth — plus ceviches and fish tacos. Also has a branch in Playacar." },
        ] },
      ],
    },
    {
      id: "romantic",
      title: "A romantic dinner",
      blocks: [
        { places: [
          { name: "Alux Restaurante", address: "Av. Benito Juárez, Col. Ejidal (between Calles 65 and 70)", desc: "Dinner inside a real underground cave, lit by candles among the stalactites. Evenings only — reserve ahead." },
        ] },
        { p: "Would you rather have the beach to yourselves? Our private [romantic dinner on the sand](/destinations/romantic-dinner) — torches, flowers, a candlelit path and your own waiter, with alcohol-free drinks — is the evening couples remember most." },
      ],
    },
    {
      id: "breakfast",
      title: "Breakfast",
      blocks: [
        { places: [
          { name: "La Cueva del Chango", address: "Calle 38 Norte, near the beach", desc: "A jungle garden of a restaurant, a few steps from the sea — fresh juices, Mexican breakfasts and a peaceful setting. Expect a wait on weekend mornings." },
          { name: "Chez Céline", address: "5a Avenida & Calle 34 Norte", desc: "A French bakery on Quinta Avenida for croissants, fresh bread and a relaxed brunch." },
        ] },
      ],
    },
    {
      id: "dishes",
      title: "Yucatecan dishes to try",
      blocks: [
        { p: "The Yucatán has its own cuisine, built on Mayan ingredients like achiote, sour orange and charred chiles. Look for these:" },
        { table: {
          head: ["Dish", "What it is"],
          rows: [
            ["Sopa de lima", "Chicken broth with the local lime, shredded chicken and crispy tortilla strips."],
            ["Pollo pibil", "Chicken marinated in achiote and sour orange, slow-cooked in banana leaves."],
            ["Cochinita pibil", "The same, made with pork — Yucatán's signature dish (not halal)."],
            ["Panuchos and salbutes", "Fried tortillas topped with shredded chicken, cabbage, avocado and pickled red onion."],
            ["Papadzules", "Tortillas filled with egg in a pumpkin-seed sauce — vegetarian."],
            ["Tikin xic", "Whole fish in achiote, grilled in banana leaf — a Mayan coastal classic."],
            ["Ceviche and aguachile", "Raw fish or shrimp 'cooked' in lime with onion, cilantro and chile."],
            ["Marquesitas", "A crisp rolled crêpe filled with cheese or Nutella — the evening street dessert on Quinta Avenida."],
            ["Agua de chaya, horchata, jamaica", "Fresh local drinks: Mayan chaya leaf, rice and cinnamon, and hibiscus."],
          ],
        } },
      ],
    },
  ],
  faqs: [
    { q: "Where can I find halal food in Playa del Carmen?", a: "Playa del Carmen has several halal restaurants, including Muslim-owned French Kebab and Ar Rayan, which serve only halal. See the full list with addresses in our [Muslim travel guide](/blog/muslim-guide-playa-del-carmen-cancun)." },
    { q: "What are the best tacos in Playa del Carmen?", a: "El Fogón, listed in the MICHELIN Guide, is the most famous — known for its tacos al pastor (pork). Ask for chicken or beef if you don't eat pork." },
    { q: "What is a romantic place for dinner in Playa del Carmen?", a: "Alux Restaurante serves dinner inside a candlelit underground cave. For total privacy, our private romantic dinner on the beach is set up just for two." },
    { q: "What food is the Yucatán famous for?", a: "Cochinita pibil (pork) and pollo pibil (chicken) slow-cooked in achiote, sopa de lima, panuchos, salbutes, papadzules and tikin xic fish." },
  ],
  cta: {
    title: "Eat well, travel privately",
    text: "Tell us what your family likes to eat and we'll point you to the right places — halal included — on every private tour we plan.",
    buttons: [
      { label: "See our tours", href: "/tours" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
};
