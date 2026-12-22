/* Hand-curated translation overrides. These win over both the cache and the AI
   translator, so brand/travel terms are always correct and consistent across
   the whole site. Keyed by the EXACT English source string, per locale.

   Use this for anything the AI gets wrong or renders inconsistently (e.g. ATV,
   which must be "Quad" in French — not "VTT", a mountain bike). Add entries as
   they're spotted; matching is exact and case-sensitive. */

import type { Locale } from "./config";

export const OVERRIDES: Partial<Record<Locale, Record<string, string>>> = {
  fr: {
    "Watch video": "Voir la vidéo",
    "Close": "Fermer",
    // Adrenaline tour (parasailing is not skydiving, snorkeling is not freediving)
    "Parasailing + Jet Ski + Private Catamaran Snorkel + Lunch": "Parachute ascensionnel + Jet Ski + Snorkeling en catamaran privé + Déjeuner",
    "A morning of thrills off Playa del Carmen: a parasailing flight over the Caribbean, then 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch to finish. Private transportation included.": "Une matinée pleine de sensations fortes au large de Playa del Carmen : un vol en parachute ascensionnel au-dessus des Caraïbes, puis 30 minutes en jet ski, une sortie en catamaran privé avec snorkeling, et un déjeuner pour terminer. Transport privé inclus.",
    "Sail along the beach on a private catamaran, then jump in and snorkel. Mask and snorkel provided.": "Naviguez le long de la plage sur un catamaran privé, puis sautez à l'eau pour faire du snorkeling. Masque et tuba fournis.",
    "Yes. The tour includes parasailing, 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch.": "Oui. L'excursion comprend le parachute ascensionnel, 30 minutes de jet ski, une sortie en catamaran privé avec snorkeling, et le déjeuner.",
    "This tour is priced on request. Message us on WhatsApp with your date and group size and we'll send you a quote.": "Le prix de cette excursion est sur demande. Écrivez-nous sur WhatsApp avec votre date et la taille de votre groupe, et nous vous enverrons un devis.",
    "[Playa del Carmen Adrenaline Tour](/tours/playa-del-carmen-adrenaline-tour): parasailing, 30 minutes on a jet ski and a private catamaran snorkelling trip, with lunch. Parasailing is for adults only.": "[Adrénaline à Playa del Carmen](/tours/playa-del-carmen-adrenaline-tour) : parachute ascensionnel, 30 minutes de jet ski et une sortie snorkeling en catamaran privé, avec déjeuner. Le parachute ascensionnel est réservé aux adultes.",
    "Sail & Snorkel": "Navigation et snorkeling",
    "Your day takes in Jet Ski and Private Catamaran.": "Au programme : jet ski et catamaran privé.",
    "A jet ski takes you out to the boat and you take off from its deck, alone or two together. Land back on the boat or with a splash in the sea.": "Un jet-ski vous emmène au bateau et vous décollez de son pont, seul ou à deux. Retour sur le bateau ou dans la mer, avec un plouf.",
    "Yes, you can fly alone or two together. A jet ski takes you to the boat, you take off from its deck, and you choose to land back on the boat or with a splash in the sea.": "Oui, vous pouvez voler seul ou à deux. Un jet-ski vous emmène au bateau, vous décollez de son pont, et vous choisissez d'atterrir sur le bateau ou dans la mer.",

    // Package / trip-style names (kept consistent everywhere they appear)
    "Honeymoon Escape": "Escapade Romantique",
    "Honeymoon & Couple": "Lune de miel & couple",

    // ATV = quad bike in French (never "VTT", which is a mountain bicycle)
    "Zipline & ATV": "Tyrolienne & Quad",
    "Zipline & ATV Adventure": "Aventure Tyrolienne & Quad",
    "A jungle adventure combining zipline and ATV riding — availability depends on the day, our team will confirm.":
      "Une aventure dans la jungle alliant tyrolienne et quad — la disponibilité dépend du jour, notre équipe confirmera.",

    // Overnight stay ≠ "nocturne" (which reads as a night-time outing).
    // Maher's request: no "nocturne" — the "2 jours, 1 nuit" subtitle already
    // carries the overnight meaning.
    "Holbox Island Overnight Escape": "Escapade sur l'île de Holbox",
    "Overnight": "1 nuit",
  },
  es: {
    "Watch video": "Ver video",
    "Close": "Cerrar",
    // Adrenaline tour (parasailing is not skydiving, snorkeling is not freediving)
    "Parasailing + Jet Ski + Private Catamaran Snorkel + Lunch": "Parasailing + Moto acuática + Snorkel en catamarán privado + Almuerzo",
    "A morning of thrills off Playa del Carmen: a parasailing flight over the Caribbean, then 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch to finish. Private transportation included.": "Una mañana de emociones frente a Playa del Carmen: un vuelo en parasailing sobre el Caribe, luego 30 minutos en moto acuática, un paseo en catamarán privado con snorkel y un almuerzo para terminar. Transporte privado incluido.",
    "Thirty minutes on a jet ski, out on the open water.": "Treinta minutos en moto acuática, en mar abierto.",
    "Sail along the beach on a private catamaran, then jump in and snorkel. Mask and snorkel provided.": "Navega a lo largo de la playa en un catamarán privado y luego salta al agua para hacer snorkel. Visor y tubo incluidos.",
    "Yes. The tour includes parasailing, 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch.": "Sí. El tour incluye parasailing, 30 minutos en moto acuática, un paseo en catamarán privado con snorkel y el almuerzo.",
    "This tour is priced on request. Message us on WhatsApp with your date and group size and we'll send you a quote.": "El precio de este tour es bajo solicitud. Escríbenos por WhatsApp con tu fecha y el tamaño de tu grupo y te enviaremos una cotización.",
    "[Playa del Carmen Adrenaline Tour](/tours/playa-del-carmen-adrenaline-tour): parasailing, 30 minutes on a jet ski and a private catamaran snorkelling trip, with lunch. Parasailing is for adults only.": "[Tour de adrenalina en Playa del Carmen](/tours/playa-del-carmen-adrenaline-tour): parasailing, 30 minutos en moto acuática y un paseo en catamarán privado con snorkel, con almuerzo. El parasailing es solo para adultos.",
    "Sail & Snorkel": "Navegación y snorkel",
    "Your day takes in Jet Ski and Private Catamaran.": "Tu día incluye moto acuática y catamarán privado.",
    "A jet ski takes you out to the boat and you take off from its deck, alone or two together. Land back on the boat or with a splash in the sea.": "Una moto acuática te lleva al barco y despegas desde su cubierta, solo o en pareja. Aterrizas de nuevo en el barco o con un chapuzón en el mar.",
    "Yes, you can fly alone or two together. A jet ski takes you to the boat, you take off from its deck, and you choose to land back on the boat or with a splash in the sea.": "Sí, pueden volar solos o dos juntos. Una moto acuática te lleva al barco, despegas desde su cubierta y eliges aterrizar de nuevo en el barco o con un chapuzón en el mar.",

    "Zipline & ATV": "Tirolesa y Cuatrimoto",

    // Same as French: no "nocturna" for the overnight escape.
    "Holbox Island Overnight Escape": "Escapada en Isla Holbox",
    "Overnight": "1 noche",
  },
  ar: {
    "Watch video": "شاهد الفيديو",
    "Close": "إغلاق",
    // Adrenaline tour (parasailing is not skydiving, snorkeling is not freediving)
    "Parasailing + Jet Ski + Private Catamaran Snorkel + Lunch": "الطيران بالمظلة الشراعية + الدراجة المائية + السنوركل من كاتاماران خاص + الغداء",
    "A morning of thrills off Playa del Carmen: a parasailing flight over the Caribbean, then 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch to finish. Private transportation included.": "صباح مليء بالإثارة قبالة Playa del Carmen: رحلة بالمظلة الشراعية فوق البحر الكاريبي، ثم 30 دقيقة على الدراجة المائية، ورحلة على كاتاماران خاص مع السنوركل، وغداء في الختام. النقل الخاص مشمول.",
    "Sail along the beach on a private catamaran, then jump in and snorkel. Mask and snorkel provided.": "أبحر بمحاذاة الشاطئ على متن كاتاماران خاص، ثم انزل إلى الماء لممارسة السنوركل. نوفر لك القناع وأنبوب التنفس.",
    "Are the jet ski and the catamaran both included?": "هل الدراجة المائية والكاتاماران مشمولان معًا؟",
    "Yes. The tour includes parasailing, 30 minutes on a jet ski, a private catamaran trip with snorkeling, and lunch.": "نعم. تشمل الرحلة الطيران بالمظلة الشراعية، و30 دقيقة على الدراجة المائية، ورحلة على كاتاماران خاص مع السنوركل، والغداء.",
    "This tour is priced on request. Message us on WhatsApp with your date and group size and we'll send you a quote.": "سعر هذه الرحلة عند الطلب. راسلنا عبر WhatsApp مع تاريخك وعدد أفراد مجموعتك وسنرسل لك عرض سعر.",
    "[Playa del Carmen Adrenaline Tour](/tours/playa-del-carmen-adrenaline-tour): parasailing, 30 minutes on a jet ski and a private catamaran snorkelling trip, with lunch. Parasailing is for adults only.": "[جولة الأدرينالين في Playa del Carmen](/tours/playa-del-carmen-adrenaline-tour): الطيران بالمظلة الشراعية، و30 دقيقة على الدراجة المائية، ورحلة سنوركل على كاتاماران خاص، مع الغداء. الطيران بالمظلة الشراعية للبالغين فقط.",
    "Sail & Snorkel": "إبحار وسنوركل",
    "Your day takes in Jet Ski and Private Catamaran.": "يشمل يومك الدراجة المائية والكاتاماران الخاص.",
  },
};
