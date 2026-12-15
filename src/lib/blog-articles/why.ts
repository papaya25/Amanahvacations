import type { Article } from "./types";

/* Maher 2026-12-15: no naming of competitors ("there are 100's"); say why to
   choose Amanah instead. From him: 24/7 concierge, focus on details, assistance
   in EN/ES/FR/AR, private tours, recommendations, help getting around the city.
   Also from him: no souvenir or sales stops, a local driver or guide who keeps
   vendors away, never rushed, a VIP experience without a VIP price.
   The rest are facts already on the site. Guides/drivers: Spanish + English on
   every tour, French on some guided ones. Don't promise Arabic-speaking guides. */

export const why: Article = {
  slug: "why-choose-amanah-vacations",
  category: "About us",
  title: "Why Choose Amanah Vacations for Your Riviera Maya Trip?",
  metaTitle: "Why Choose Amanah Vacations: Private Tours in Playa del Carmen",
  description:
    "Private tours at your own pace, no souvenir shop stops, a 24/7 concierge and help in four languages. What makes Amanah Vacations different in Playa del Carmen.",
  excerpt:
    "Hundreds of companies sell tours in the Riviera Maya. Here is what you get with us, and when another company may suit you better.",
  keywords: [
    "best private tour company Playa del Carmen",
    "private tour operator Riviera Maya",
    "family tour company Playa del Carmen",
    "24/7 concierge Playa del Carmen",
    "French speaking tour operator Playa del Carmen",
    "Amanah Vacations",
  ],
  eyebrow: "About us · Playa del Carmen",
  subtitle: "What you get with us, and when another company may suit you better",
  hero: "/images/dream-adventure.jpg",
  heroAlt: "A couple walking alone on a sunlit jungle path towards the sea",
  published: "2026-12-15",
  updated: "2026-12-15",
  intro: [
    "Hundreds of companies sell tours in Playa del Carmen, and many of them visit the same places. The difference is how your day feels, and who looks after you before, during and after it.",
    "Amanah means trust in Arabic. We are a local company based in Playa del Carmen. We run private tours only, and we take care of the whole trip, not just the day you booked.",
  ],
  sections: [
    {
      id: "compare",
      title: "A shared group tour or a day with us",
      blocks: [
        { table: {
          head: ["", "Typical shared tour", "Amanah Vacations"],
          rows: [
            ["Who comes", "Strangers from several hotels", "Only your group"],
            ["Pickup", "Set time, several hotel stops", "Your door, at a time you agree with us"],
            ["Pace", "The same schedule for everyone", "Yours: stay longer or stop when you need to"],
            ["Shopping stops", "Common", "None, unless you ask"],
            ["Price", "Per person", "One price for your whole group"],
            ["Atmosphere", "Depends on the group", "Calm and family-friendly, no alcohol or party music"],
            ["Help after the tour", "Often none", "24/7 concierge on WhatsApp"],
          ],
        } },
      ],
    },
    {
      id: "reasons",
      title: "Thirteen reasons our guests choose us",
      blocks: [
        { h3: "1. Every tour is private" },
        { p: "It is always just your family or friends, with your own air-conditioned vehicle. You never wait for other passengers." },
        { h3: "2. You are never rushed" },
        { p: "We go at your pace. Stay longer in the cenote, take the photo again, stop for a rest or leave early. Nobody is looking at a watch." },
        { h3: "3. No souvenir shops, no sales stops" },
        { p: "Many tours stop at shops where you are expected to buy something. Ours do not. You spend your time at the places you came to see." },
        { h3: "4. A local by your side" },
        { p: "You are always with a local driver or guide who knows the area and the people, and who politely keeps pushy sellers away, so you can relax." },
        { h3: "5. A concierge, 24 hours a day" },
        { p: "Our concierge is on WhatsApp day and night during your trip. A change of plan, a late flight or a question about dinner: you write to one team that already knows your trip." },
        { h3: "6. We care about the details" },
        { p: "Pregnant guests, a grandparent who walks slowly, a food allergy, a birthday, a child who hates boats: tell us, and we plan around it. We will also tell you when a tour is not right for you." },
        { h3: "7. Help in four languages" },
        { p: "Our team assists you in English, Spanish, French and Arabic, from the first message to the last day. On the tours, drivers and guides speak English and Spanish, and French-speaking guides are available on guided tours such as [Chichén Itzá](/tours/chichen-itza-valladolid)." },
        { h3: "8. Honest local recommendations" },
        { p: "We live here. Ask us where to eat, which beach is clear of seaweed this week, or which tour to skip. Our [blog](/blog) shares much of it for free." },
        { h3: "9. Help getting around town" },
        { p: "Not only on tour days. If you need to get to a restaurant, a supermarket, a beach or an appointment in the city, we help you arrange the transport." },
        { h3: "10. Everything in one place" },
        { p: "[Airport transfers](/airport-transfers), [tours](/tours), park tickets, [packages](/packages), a condo, villa or hotel, a private chef or a yacht. One team arranges it all, so the pieces fit together." },
        { h3: "11. A VIP experience without the VIP price" },
        { p: "Your own vehicle, your own schedule and a concierge on call are part of every tour, not a luxury extra. Most of our tours and packages show the full price for your group size online. The bigger your group, the less each person pays. Pickup from hotels and Airbnbs in Playa del Carmen is free." },
        { h3: "12. Calm days that suit every family" },
        { p: "No alcohol, no loud music, no party atmosphere. Families of every background feel comfortable with us. For Muslim travellers we also arrange [halal-friendly options](/halal), and drivers stop for prayer when you ask." },
        { h3: "13. Clear rules if plans change" },
        { p: "Cancel 72 hours or more before your date and you get a full refund, minus payment processing fees. If dangerous weather stops the tour, you choose: a full refund or another date. The details are in our [terms](/terms-and-conditions)." },
      ],
    },
    {
      id: "not-for-you",
      title: "When another company may suit you better",
      blocks: [
        { p: "We would rather say it now than disappoint you later." },
        { list: [
          "You travel alone on a tight budget. Our tours are booked for at least 2 people, and a shared bus tour will cost less.",
          "You want to meet other travellers on the day.",
          "You are looking for a party boat or an open bar.",
        ] },
      ],
    },
    {
      id: "check",
      title: "What to ask any tour company before you book",
      blocks: [
        { p: "Whoever you choose, these questions help you avoid surprises:" },
        { list: [
          "Is the tour really private, or only a small shared group?",
          "Which entrance fees, meals and equipment are included?",
          "Is the price per person or for the whole group?",
          "Does the tour stop at souvenir shops, and for how long?",
          "Who do I call if something goes wrong, and do they answer at night?",
          "What happens if I cancel, or if the weather is bad?",
          "How long will I spend in the car?",
        ] },
      ],
    },
  ],
  faqs: [
    { q: "What makes Amanah Vacations different from other tour companies in Playa del Carmen?", a: "Every tour is private and goes at your pace, with a local driver or guide and no souvenir shop stops. A concierge is available 24/7 on WhatsApp, the team assists you in English, Spanish, French and Arabic, and the atmosphere is calm and family-friendly, with no alcohol or party music." },
    { q: "Do your tours stop at souvenir shops?", a: "No. We skip souvenir shops and sales stops. If you would like to buy a gift or visit a market, just ask and we will take you." },
    { q: "Is Amanah Vacations only for Muslim travellers?", a: "No. We welcome families, couples and groups of every background. Our tours are calm and alcohol-free, and halal-friendly options are there for those who want them." },
    { q: "Can Amanah Vacations help us outside the tours?", a: "Yes. We help with airport transfers, places to stay, restaurant and beach recommendations, and getting around the city." },
    { q: "Which languages does the team speak?", a: "Our team assists you in English, Spanish, French and Arabic. Drivers and guides speak English and Spanish, with French-speaking guides available on some guided tours." },
    { q: "Are private tours more expensive than shared tours?", a: "For one or two people, usually yes. For a family or a group the difference gets smaller, because you pay one price for everyone and the cost per person goes down as the group grows." },
  ],
  cta: {
    title: "Tell us about your trip",
    text: "Who is coming, when, and what matters to you. We will suggest a plan, and there is no obligation.",
    buttons: [
      { label: "Write to us", href: "/contact" },
      { label: "See our private tours", href: "/tours" },
    ],
  },
};
