import type { Locale } from '../../../shared/kernel/locale';
import type { RouteKey } from '../../../shared/kernel/localizedRoutes';
import type { SeoGuideCategory, SeoMetadata } from '../types/seoTypes';

import { SITE_URL } from '../../../shared/kernel/siteUrl';

export { SITE_URL };

export const DEFAULT_SEO_IMAGE =
  'https://firebasestorage.googleapis.com/v0/b/gen-lang-client-0788355965.firebasestorage.app/o/Marca%2F412E6CA0-01A8-48B1-B07B-BA4233C81769.png?alt=media&token=ff7e5442-a701-4854-aefc-1e36bb5fbd34';

/** Rota de listagem usada como URL canônica dos itens de cada categoria. */
export const CATEGORY_ROUTE_KEY: Record<SeoGuideCategory | 'event', RouteKey> = {
  restaurant: 'restaurants',
  hotel: 'stays',
  tour: 'tours',
  transfer: 'transfers',
  rental: 'rentals',
  sight: 'attractions',
  tips: 'guide',
  event: 'events',
};

export const OG_LOCALE: Record<Locale, string> = { 'pt-BR': 'pt_BR', en: 'en_US', fr: 'fr_FR' };

type RouteText = { title: string; description: string };

/**
 * Títulos e descrições por rota e idioma. Iguais a `seo.routes` de src/shared/i18n/resources.ts
 * (o teste de paridade compara os dois).
 */
export const ROUTE_SEO_TEXTS: Record<RouteKey, Record<Locale, RouteText>> = {
  explore: {
    'pt-BR': {
      title: 'Use Guide: passeios, eventos, hospedagem e restaurantes',
      description:
        'Reserve passeios, compre ingressos e encontre onde ficar e onde comer, com avaliações verificadas. Comece por Jericoacoara, Preá e Barrinha.',
    },
    en: {
      title: 'Use Guide: tours, events, stays and restaurants',
      description:
        'Book tours, buy tickets and find where to stay and eat, with verified reviews. Start with Jericoacoara, Preá and Barrinha.',
    },
    fr: {
      title: 'Use Guide : sorties, événements, hébergement, restaurants',
      description:
        'Réservez des excursions, achetez des billets et trouvez où dormir et où manger, avec des avis vérifiés. Commencez par Jericoacoara, Preá et Barrinha.',
    },
  },
  experiences: {
    'pt-BR': {
      title: 'Passeios, eventos e atrações | Use Guide',
      description:
        'Passeios, eventos e atrações em Jericoacoara, Preá e Barrinha, com preços, avaliações verificadas e reserva pelo app.',
    },
    en: {
      title: 'Tours, events and attractions | Use Guide',
      description:
        'Tours, events and attractions in Jericoacoara, Preá and Barrinha, with prices, verified reviews and booking in the app.',
    },
    fr: {
      title: 'Excursions, événements et attractions | Use Guide',
      description:
        'Excursions, événements et attractions à Jericoacoara, Preá et Barrinha, avec les prix, des avis vérifiés et la réservation dans l’app.',
    },
  },
  services: {
    'pt-BR': {
      title: 'Hospedagem, restaurantes, translados e aluguéis | Use Guide',
      description:
        'Hospedagem, restaurantes, translados e aluguéis em Jericoacoara, Preá e Barrinha, com avaliações verificadas.',
    },
    en: {
      title: 'Stays, restaurants, transfers and rentals | Use Guide',
      description:
        'Stays, restaurants, transfers and rentals in Jericoacoara, Preá and Barrinha, with verified reviews.',
    },
    fr: {
      title: 'Hébergement, restaurants, transferts, locations | Use Guide',
      description:
        'Hébergements, restaurants, transferts et locations à Jericoacoara, Preá et Barrinha, avec des avis vérifiés.',
    },
  },
  events: {
    'pt-BR': {
      title: 'Eventos e ingressos | Use Guide',
      description:
        'Fique por dentro das festas, sunsets, campeonatos de kitesurf e eventos culturais em Jericoacoara e região.',
    },
    en: {
      title: 'Events and tickets | Use Guide',
      description:
        'Parties, sunsets, kitesurf competitions and cultural events in Jericoacoara and the region.',
    },
    fr: {
      title: 'Événements et billets | Use Guide',
      description:
        'Fêtes, couchers de soleil, compétitions de kitesurf et événements culturels à Jericoacoara et dans la région.',
    },
  },
  tours: {
    'pt-BR': {
      title: 'Passeios com reserva pelo app | Use Guide',
      description:
        'Passeios de buggy, quadriciclo, lagoas cristalinas e roteiros imperdíveis no litoral leste e oeste de Jericoacoara.',
    },
    en: {
      title: 'Tours you can book in the app | Use Guide',
      description:
        'Buggy and quad bike tours, crystal-clear lagoons and must-do routes around Jericoacoara.',
    },
    fr: {
      title: 'Excursions à réserver dans l’app | Use Guide',
      description:
        'Excursions en buggy et en quad, lagunes cristallines et itinéraires incontournables autour de Jericoacoara.',
    },
  },
  transfers: {
    'pt-BR': {
      title: 'Translados: veículos, capacidade e reserva | Use Guide',
      description:
        'Transfers entre Fortaleza, Jijoca, Jericoacoara, Preá e Barrinha: veículos, capacidade e reserva.',
    },
    en: {
      title: 'Transfers: vehicles, capacity and booking | Use Guide',
      description:
        'Transfers between Fortaleza, Jijoca, Jericoacoara, Preá and Barrinha: vehicles, capacity and booking.',
    },
    fr: {
      title: 'Transferts : véhicules, capacité, réservation | Use Guide',
      description:
        'Transferts entre Fortaleza, Jijoca, Jericoacoara, Preá et Barrinha : véhicules, capacité et réservation.',
    },
  },
  rentals: {
    'pt-BR': {
      title: 'Aluguel de quadriciclos, buggies e bicicletas | Use Guide',
      description:
        'Aluguel de quadriciclos, buggies, bicicletas e equipamentos em Jericoacoara e região.',
    },
    en: {
      title: 'Quad bike, buggy and bicycle rentals | Use Guide',
      description: 'Rent ATVs, buggies, bikes and gear in Jericoacoara and the region.',
    },
    fr: {
      title: 'Location de quads, buggys et vélos | Use Guide',
      description:
        'Location de quads, buggys, vélos et équipements à Jericoacoara et dans la région.',
    },
  },
  stays: {
    'pt-BR': {
      title: 'Hotéis e pousadas | Use Guide',
      description:
        'Seleção curada das melhores pousadas, hotéis boutique e resorts à beira-mar em Jeri, Preá e Barrinha.',
    },
    en: {
      title: 'Hotels and guesthouses | Use Guide',
      description:
        'A curated selection of the best inns, boutique hotels and beachfront resorts in Jeri, Preá and Barrinha.',
    },
    fr: {
      title: 'Hôtels et maisons d’hôtes | Use Guide',
      description:
        'Une sélection des meilleures pousadas, hôtels boutique et resorts en bord de mer à Jeri, Preá et Barrinha.',
    },
  },
  restaurants: {
    'pt-BR': {
      title: 'Restaurantes e bares | Use Guide',
      description:
        'Descubra os melhores restaurantes, bares de praia, frutos do mar frescos e alta gastronomia de Jeri e Preá.',
    },
    en: {
      title: 'Restaurants and bars | Use Guide',
      description:
        'The best restaurants, beach bars, fresh seafood and fine dining in Jeri and Preá.',
    },
    fr: {
      title: 'Restaurants et bars | Use Guide',
      description:
        'Les meilleurs restaurants, bars de plage, fruits de mer frais et la haute gastronomie de Jeri et Preá.',
    },
  },
  attractions: {
    'pt-BR': {
      title: 'Atrações e pontos turísticos | Use Guide',
      description:
        'Pedra Furada, Duna do Pôr do Sol, Lagoas e os cartões-postais mais famosos do Parque Nacional de Jericoacoara.',
    },
    en: {
      title: 'Attractions and sights | Use Guide',
      description:
        'Pedra Furada, Sunset Dune, the lagoons and the most famous postcards of Jericoacoara National Park.',
    },
    fr: {
      title: 'Attractions et sites touristiques | Use Guide',
      description:
        'Pedra Furada, la Dune du Coucher de Soleil, les lagunes et les cartes postales du Parc National de Jericoacoara.',
    },
  },
  guide: {
    'pt-BR': {
      title: 'Dicas de viagem | Use Guide',
      description:
        'Tudo o que você precisa saber: taxa de turismo, como chegar, melhor época, traslados e dicas essenciais.',
    },
    en: {
      title: 'Travel tips | Use Guide',
      description:
        'Everything you need to know: tourism fee, how to get there, best season, transfers and essential tips.',
    },
    fr: {
      title: 'Conseils de voyage | Use Guide',
      description:
        "Tout ce qu'il faut savoir : taxe touristique, comment venir, meilleure saison, transferts et conseils essentiels.",
    },
  },
};

/** Rotas fora do mapa de idiomas: nunca indexadas. */
export const NON_LOCALIZED_ROUTE_SEO: Record<string, SeoMetadata> = {
  '/admin': {
    title: 'Painel Administrativo | Use Guide',
    description: 'Área de gestão e moderação de conteúdo do Use Guide.',
    robots: 'noindex, nofollow',
    type: 'website',
  },
  // Página dos links dos e-mails da conta (D22), igual a ACCOUNT_ACTION_PATH do frontend.
  '/conta/acao': {
    title: 'Conta Use Guide | Use Guide',
    description: 'Confirmação de e-mail e nova senha da conta Use Guide.',
    robots: 'noindex, nofollow',
    type: 'website',
  },
  // Volta do Stripe depois do pagamento (rota do app sem idioma).
  '/checkout/result': {
    title: 'Pagamento | Use Guide',
    description: 'Resultado do pagamento no Use Guide.',
    robots: 'noindex, nofollow',
    type: 'website',
  },
};

/** Página do destino (D37), com `{{name}}` no lugar do nome. Iguais a `seo.destination` do i18n. */
export const DESTINATION_SEO_TEXTS: Record<Locale, RouteText> = {
  'pt-BR': {
    title: '{{name}}: o que fazer, onde ficar e onde comer | Use Guide',
    description:
      'Passeios, eventos, hospedagem, restaurantes, translados e aluguéis em {{name}}, com avaliações verificadas e reserva pelo app.',
  },
  en: {
    title: '{{name}}: things to do, where to stay and eat | Use Guide',
    description:
      'Tours, events, stays, restaurants, transfers and rentals in {{name}}, with verified reviews and booking in the app.',
  },
  fr: {
    title: '{{name}} : que faire, où dormir et où manger | Use Guide',
    description:
      'Excursions, événements, hébergements, restaurants, transferts et locations à {{name}}, avec des avis vérifiés et la réservation dans l’app.',
  },
};

/** Lista dos destinos (D37); igual a `seo.destinations` do i18n (teste de paridade). */
export const DESTINATIONS_INDEX_SEO_TEXTS: Record<Locale, RouteText> = {
  'pt-BR': {
    title: 'Escolha seu destino | Use Guide',
    description:
      'Escolha o destino e veja passeios, eventos, hospedagem, restaurantes, translados e aluguéis do lugar, com avaliações verificadas e reserva pelo app.',
  },
  en: {
    title: 'Choose your destination | Use Guide',
    description:
      'Choose a destination and see its tours, events, stays, restaurants, transfers and rentals, with verified reviews and booking in the app.',
  },
  fr: {
    title: 'Choisissez votre destination | Use Guide',
    description:
      'Choisissez une destination et découvrez ses excursions, événements, hébergements, restaurants, transferts et locations, avec des avis vérifiés et la réservation dans l’app.',
  },
};
