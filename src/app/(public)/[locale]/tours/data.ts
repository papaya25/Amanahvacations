/* Tour catalogue data — kept in a plain module (no "use client") so both the
   client ToursClient and the server tours page can import it. The server page
   translates it for display; the `key` is the stable id used for server-side
   price verification and must never be translated. */

export type Stop = [string, string, string];
export type Tour = {
  key: string | null;
  name: string;
  sub: string;
  dur: string;
  /** Legacy per-person price (MXN) — fallback only when `groupPrices` is
      absent. When tiers exist they are the price authority. */
  price: number | null;
  /** Optional per-person sale price (MXN), legacy pricing only. */
  offer?: number;
  /** TOTAL group price (MXN) per group size — the group discount is built in
      (a bigger group pays less per person). Keys are pax counts; the smallest
      key is the minimum bookable group (e.g. Cozumel starts at 3). */
  groupPrices?: Record<number, number>;
  img: string;
  desc: string;
  stops: Stop[];
  onreq?: boolean;
};

/** Parse an admin-saved pax→total map (string keys, from JSON) into a clean
    numeric groupPrices map; null when empty/invalid. Client-safe. */
export function parseTierPrices(prices?: Record<string, number>): Record<number, number> | null {
  if (!prices) return null;
  const out: Record<number, number> = {};
  for (const [k, v] of Object.entries(prices)) {
    const pax = Number(k);
    const total = Number(v);
    if (Number.isFinite(pax) && pax > 0 && Number.isFinite(total) && total > 0) out[pax] = total;
  }
  return Object.keys(out).length ? out : null;
}

/** Selectable group sizes for a tour, smallest first. */
/** Every tour is booked for at least 2 people (Maher, Nov 2026). */
export const MIN_TOUR_PEOPLE = 2;

/** The Ultimate Akumal Experience (boat along the coast + spring-fed lagoon):
    only possible from 4 people, an optional extra per person on the Akumal tours. */
export const AKUMAL_BOAT = { name: "The Ultimate Akumal Experience", tours: ["akumalcenotes", "akumaltulum"], minPeople: 4, perPerson: 800 };
export const akumalBoatTotal = (key: string | null | undefined, people: number) =>
  key && AKUMAL_BOAT.tours.includes(key) && people >= AKUMAL_BOAT.minPeople ? AKUMAL_BOAT.perPerson * people : 0;
/** Same extra inside a package (they all include an Akumal day), except the Honeymoon. Cart add-on id "akumalboat". */
export const akumalBoatPackageTotal = (pkgId: string, people: number) =>
  pkgId !== "honeymoon" && people >= AKUMAL_BOAT.minPeople ? AKUMAL_BOAT.perPerson * people : 0;

export function tourPaxOptions(t: Pick<Tour, "groupPrices">): number[] {
  return t.groupPrices
    ? Object.keys(t.groupPrices).map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
    : [];
}

/** Total group price (MXN) for `pax` people, clamping to the nearest offered
    tier (below-minimum pays the minimum-group price). Null when unpriced. */
export function tourTotalFor(t: Pick<Tour, "groupPrices" | "price">, people: number): number | null {
  const pax = Math.max(MIN_TOUR_PEOPLE, people);
  const opts = tourPaxOptions(t);
  if (opts.length) {
    const clamped = Math.min(Math.max(pax, opts[0]), opts[opts.length - 1]);
    // Exact tier when offered; otherwise the nearest tier below.
    const tier = opts.filter((n) => n <= clamped).pop() ?? opts[0];
    return t.groupPrices![tier] ?? null;
  }
  return t.price != null && t.price > 0 ? t.price * pax : null;
}

export const TOURS: Tour[] = [
  {
    key: "akumalcenotes", name: "Akumal Sea Turtles, Snorkeling & Cenotes", sub: "Dos Ojos Cenote + Akumal Snorkeling",
    dur: "6 hours", price: 3500,
    groupPrices: { 2: 7000, 3: 9750, 4: 12000, 5: 13750, 6: 15000 },
    img: "/images/tours/akumalcenotes.jpg",
    desc: "Swim through the sacred chambers of Cenote Dos Ojos, then snorkel alongside sea turtles in Akumal Bay.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen", "Private, air-conditioned van pickup from your hotel or villa. Cold water and refreshments on board."],
      ["1–2 Hours", "Cenote Dos Ojos", "Swim through crystal-clear water beneath ancient limestone formations."],
      ["Midday · Snorkel", "Akumal Bay", "Snorkel the reef among sea turtles, tropical fish, and living coral. Groups of 4 or more can add The Ultimate Akumal Experience: a small boat along the coast to see Akumal from the sea, then to a spring-fed lagoon to swim and snorkel."],
      ["Afternoon · At Leisure", "Akumal Beach", "Free time on the sand to rinse off and relax before the drive back."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "tulumcenotes", name: "Tulum Ruins & Cenotes", sub: "Dos Ojos Cenote + Tulum Archaeological Site",
    dur: "6–8 hours", price: 3500,
    groupPrices: { 2: 7000, 3: 9000, 4: 10800, 5: 12500, 6: 15000 },
    img: "/images/tours/tulumcenotes.jpg",
    desc: "A private guided tour of the only Maya city built on the coast, plus a swim in Cenote Dos Ojos.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen", "Private, air-conditioned van pickup from your hotel or villa."],
      ["1–2 Hours", "Cenote Dos Ojos", "A refreshing swim in one of the region's most beautiful cenotes."],
      ["Guided Tour", "Tulum Archaeological Site", "Explore the clifftop Maya ruins above the Caribbean with your private guide."],
      ["Afternoon · Your Choice", "City Tour or Playa Ruinas", "Relax on the beach below the ruins, or a short city tour."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "cobacenotes", name: "Coba Ruins & Jungle Cenotes", sub: "Coba Zone + Choo-Ha & Tankach-Ha",
    dur: "Full day", price: 3800,
    groupPrices: { 2: 7600, 3: 9900, 4: 11200, 5: 11500, 6: 13200 },
    img: "/images/tours/cobacenotes.jpg",
    desc: "Climb into the jungle to Nohoch Mul, the second-tallest pyramid on the Yucatán Peninsula, then cool off in two hidden cenotes.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen", "Private, air-conditioned van pickup from your hotel or villa."],
      ["Guided Tour", "Coba Archaeological Zone", "Explore the jungle-wrapped ruins and the towering Nohoch Mul pyramid."],
      ["Swim & Explore", "Cenote Choo-Ha", "Cool off in a stunning underground cenote."],
      ["Swim & Explore", "Cenote Tankach-Ha", "A second hidden cenote, deep in the jungle."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "cozumel", name: "Cozumel Private Boat Snorkeling", sub: "El Cielo, El Cielito, Colombia & Palancar Reefs",
    dur: "Approx. 4 hours", price: 6650,
    groupPrices: { 2: 13300, 3: 13950, 4: 14850, 5: 16800, 6: 18700 },
    img: "/images/tours/cozumel.jpg",
    desc: "A private boat to four of Cozumel's best reefs, with fresh ceviche and drinks on board, all included.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen to Cozumel", "Pickup and ferry crossing to the island."],
      ["Snorkel Stop", "El Cielo & El Cielito Reefs", "Crystal-clear shallow reefs famous for starfish."],
      ["Snorkel Stop", "Colombia & Palancar Reefs", "Vibrant coral gardens teeming with life."],
      ["Onboard", "Snacks & Drinks", "Fresh ceviche, snacks and drinks on your private boat, all included."],
      ["Afterwards", "Downtown Cozumel", "A short guided tour of the island's charming downtown before the ferry back."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "akumaltulum", name: "Tulum & Akumal", sub: "Dos Ojos + Tulum Ruins + Akumal Snorkeling",
    dur: "Full day", price: 4500,
    groupPrices: { 2: 9000, 3: 10500, 4: 12000, 5: 12500, 6: 15000 },
    img: "/images/tours/akumaltulum.jpg",
    desc: "The best of both worlds — ancient ruins, a sacred cenote, and sea turtles in one action-packed day.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen", "Private, air-conditioned van pickup."],
      ["Swim & Explore", "Cenote Dos Ojos", "A refreshing swim beneath limestone formations."],
      ["Guided Tour", "Tulum Archaeological Site", "The clifftop Maya ruins above the Caribbean."],
      ["Snorkel", "Akumal Bay", "Snorkel the reef among sea turtles and living coral. Groups of 4 or more can add The Ultimate Akumal Experience: a small boat along the coast to a spring-fed lagoon to swim and snorkel."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "chichen", name: "Chichen Itza & Valladolid", sub: "New 7 Wonders + Suytun & Samulá Cenotes",
    dur: "Full day", price: 4500,
    groupPrices: { 2: 9000, 3: 12000, 4: 14000, 5: 15000, 6: 18000 },
    img: "/images/tours/chichen.jpg",
    desc: "A wonder of the world, a colonial pueblo mágico, and two of the Yucatán's most beautiful cenotes.",
    stops: [
      ["Early Morning · Pickup", "Playa del Carmen", "An early start for a full day of wonders."],
      ["Guided Tour", "Chichen Itza", "A private guided tour of the Wonder of the World."],
      ["Swim & Explore", "Cenote Samulá", "A beautiful cave cenote near Chichen Itza."],
      ["Swim & Explore", "Cenote Suytun", "The famous Valladolid cenote with its iconic light beam."],
      ["Town Visit", "Valladolid", "A charming colonial pueblo mágico."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "rutacenotes", name: "Ruta de Cenotes", sub: "4 Cenotes + Diving Platform + Zip Line",
    dur: "Half day", price: 3350,
    groupPrices: { 2: 6700, 3: 8550, 4: 9700, 5: 11550, 6: 12700 },
    img: "/images/tours/rutacenotes.jpg",
    desc: "Two open-air and two underground cenotes, a diving platform, and a water zip line in one jungle park.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen", "Private, air-conditioned van pickup."],
      ["Swim & Explore", "Two Open-Air Cenotes", "Sunlit cenotes surrounded by jungle."],
      ["Swim & Explore", "Two Underground Cenotes", "Mysterious cave cenotes."],
      ["Adventure", "Diving Platform & Zip Line", "A diving platform and a water zip line over a cenote."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "siankaan", name: "Sian Ka'an Deluxe", sub: "UNESCO Biosphere Reserve · Boat Tour + Reef Snorkel",
    dur: "Full day", price: 4000,
    groupPrices: { 2: 8000, 3: 10100, 4: 12250, 5: 14700, 6: 16500 },
    img: "/images/tours/siankaan.jpg",
    desc: "Cruise the crystal-clear lagoons of a UNESCO World Heritage reserve in search of wild dolphins, sea turtles, crocodiles and exotic birds, then snorkel the coral reef.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen", "Private, air-conditioned van pickup from your hotel or villa."],
      ["Boat Tour", "Sian Ka'an Lagoons", "Cruise the lagoons with a certified guide in your language, looking for dolphins*, sea turtles, crocodiles and birds."],
      ["Reef Snorkel", "Caribbean Coral Reef", "Snorkel among colorful tropical fish. Life jacket, mask and snorkel included."],
      ["Return", "Back to Playa del Carmen", "Includes the federal reserve entrance fee. *Dolphin sightings depend on nature."],
    ],
  },
  {
    key: "jungle-adventure", name: "Jungle Adventure", sub: "Xenotes by Xcaret · 4 Cenotes + Zip Lines + Rappel + Kayak + Picnic",
    dur: "7–8 hours", price: 3125,
    groupPrices: { 2: 6250, 3: 8950, 4: 10950, 5: 12550, 6: 14100 },
    img: "/images/tours/jungle.jpg",
    desc: "Xcaret's Xenotes tour: four different cenotes in one day (open, semi-open, ancient and cavern) with zip lines, jumps into the water, kayaking, swimming and a rappel down into a cavern, then a picnic in the jungle.",
    stops: [
      ["Morning · Private Pickup", "Playa del Carmen", "100% private transportation with an experienced guide. All equipment included."],
      ["Cenotes 1 & 2", "Open and Semi-Open Cenotes", "Zip lines and jumps into the open cenote; kayak and swim in the calm, semi-open one."],
      ["Cenotes 3 & 4", "Ancient and Cavern Cenotes", "More zip lines and jumps, then an assisted rappel down into the cavern cenote."],
      ["Picnic", "In the Jungle", "A picnic lunch with soup, salads, breads and cheeses, with water, soft drinks and coffee. Life jacket, mask, kayak and rappel gear included."],
      ["Return", "Back to Playa del Carmen", ""],
    ],
  },
  {
    key: "holbox", name: "Holbox Island", sub: "Private Boat · Cenote Yalahau + Isla Pasión + Punta Mosquito + Holbox Town",
    dur: "Full day (~12 hours)", price: 5250,
    groupPrices: { 2: 10500, 3: 10800, 4: 12000, 5: 13500, 6: 16200 },
    img: "/images/tours/holbox.jpg",
    desc: "A car-free island of flamingos, bioluminescent water, and untouched beaches — explored by private boat, with unlimited water and soft drinks on board.",
    stops: [
      ["Morning · Private Pickup", "Your Hotel or Airbnb → Chiquilá", "We pick you up directly and drive you to the port of Chiquilá, where your private boat is waiting."],
      ["First Stop", "Cenote Yalahau", "Your boat stops at this freshwater cenote by the mangroves for a refreshing swim before the islands."],
      ["Next Stop", "Isla Pasión", "A stunning island famous for its migratory birds — we arrive among the first visitors of the day to enjoy its peaceful beauty."],
      ["Swim & Relax", "Punta Mosquito", "One of the most beautiful beaches in the world — crystal-clear water, white sand and complete relaxation."],
      ["Lunch", "Beachfront Restaurant", "A delicious meal with your feet in the sand and an incredible ocean view."],
      ["Explore", "Downtown Holbox by Golf Cart", "The island's history, colorful street art and charming church — finishing with a special local surprise."],
      ["Return", "Chiquilá → Your Hotel", "Back by boat to Chiquilá, then comfortable private transport to your hotel or Airbnb."],
    ],
  },
  {
    key: "adrenaline", name: "Playa del Carmen Adrenaline Tour", sub: "Parasailing + Jet Ski + Private Catamaran Snorkel + Lunch",
    dur: "Half day", price: null, onreq: true, img: "/images/parks/parasailing.jpg",
    desc: "A morning of thrills off Playa del Carmen: a parasailing flight over the Caribbean, then 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch to finish. Private transportation included.",
    stops: [
      ["Morning · Private Pickup", "Your Hotel or Airbnb", "Private, air-conditioned transportation to the beach."],
      ["Parasailing", "Playa del Carmen", "A jet ski takes you out to the boat and you take off from its deck, alone or two together. Land back on the boat or with a splash in the sea."],
      ["30 Minutes", "Jet Ski", "Thirty minutes on a jet ski, out on the open water."],
      ["Sail & Snorkel", "Private Catamaran", "Sail along the beach on a private catamaran, then jump in and snorkel. Mask and snorkel provided."],
      ["Lunch", "Playa del Carmen", "Lunch after your activities."],
      ["Return", "Back to Your Hotel", "Private transportation back to your hotel or Airbnb."],
    ],
  },
  {
    key: null, name: "Isla Contoy National Park", sub: "Ixlaché Reef + Isla Contoy + Isla Mujeres",
    dur: "Full day", price: null, onreq: true, img: "/images/tours/contoy.jpg",
    desc: "A protected bird sanctuary limited to 200 visitors a day — the wildest corner of the Mexican Caribbean. Arranged personally with you.",
    stops: [],
  },
];
