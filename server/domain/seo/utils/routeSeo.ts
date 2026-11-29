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
      title: 'Use Guide | Guia de Jericoacoara, Preá e Barrinha',
      description:
        'Descubra as melhores experiências, pousadas, restaurantes, passeios e condições de vento em tempo real em Jericoacoara, Preá e Barrinha.',
    },
    en: {
      title: 'Use Guide | Jericoacoara, Preá & Barrinha Travel Guide',
      description:
        'Discover the best experiences, inns, restaurants, tours and real-time wind conditions in Jericoacoara, Preá and Barrinha.',
    },
    fr: {
      title: 'Use Guide | Guide de Jericoacoara, Preá et Barrinha',
      description:
        'Découvrez les meilleures expériences, pousadas, restaurants, excursions et le vent en temps réel à Jericoacoara, Preá et Barrinha.',
    },
  },
  experiences: {
    'pt-BR': {
      title: 'Experiências em Jericoacoara, Preá e Barrinha | Use Guide',
      description:
        'Passeios, eventos e atrações em Jericoacoara, Preá e Barrinha, com preços, avaliações verificadas e reserva pelo app.',
    },
    en: {
      title: 'Experiences in Jericoacoara, Preá & Barrinha | Use Guide',
      description:
        'Tours, events and attractions in Jericoacoara, Preá and Barrinha, with prices, verified reviews and booking in the app.',
    },
    fr: {
      title: 'Expériences à Jericoacoara, Preá et Barrinha | Use Guide',
      description:
        'Excursions, événements et attractions à Jericoacoara, Preá et Barrinha, avec les prix, des avis vérifiés et la réservation dans l’app.',
    },
  },
  services: {
    'pt-BR': {
      title: 'Serviços em Jericoacoara, Preá e Barrinha | Use Guide',
      description:
        'Hospedagem, restaurantes, translados e aluguéis em Jericoacoara, Preá e Barrinha, com avaliações verificadas.',
    },
    en: {
      title: 'Services in Jericoacoara, Preá & Barrinha | Use Guide',
      description:
        'Stays, restaurants, transfers and rentals in Jericoacoara, Preá and Barrinha, with verified reviews.',
    },
    fr: {
      title: 'Services à Jericoacoara, Preá et Barrinha | Use Guide',
      description:
        'Hébergements, restaurants, transferts et locations à Jericoacoara, Preá et Barrinha, avec des avis vérifiés.',
    },
  },
  events: {
    'pt-BR': {
      title: 'Eventos & Experiências | Use Guide',
      description:
        'Fique por dentro das festas, sunsets, campeonatos de kitesurf e eventos culturais em Jericoacoara e região.',
    },
    en: {
      title: 'Events & Experiences | Use Guide',
      description:
        'Parties, sunsets, kitesurf competitions and cultural events in Jericoacoara and the region.',
    },
    fr: {
      title: 'Événements & Expériences | Use Guide',
      description:
        'Fêtes, couchers de soleil, compétitions de kitesurf et événements culturels à Jericoacoara et dans la région.',
    },
  },
  tours: {
    'pt-BR': {
      title: 'Aventura & Passeios | Use Guide',
      description:
        'Passeios de buggy, quadriciclo, lagoas cristalinas e roteiros imperdíveis no litoral leste e oeste de Jericoacoara.',
    },
    en: {
      title: 'Adventure & Tours | Use Guide',
      description:
        'Buggy and quad bike tours, crystal-clear lagoons and must-do routes around Jericoacoara.',
    },
    fr: {
      title: 'Aventure & Excursions | Use Guide',
      description:
        'Excursions en buggy et en quad, lagunes cristallines et itinéraires incontournables autour de Jericoacoara.',
    },
  },
  transfers: {
    'pt-BR': {
      title: 'Translados em Jericoacoara | Use Guide',
      description:
        'Transfers entre Fortaleza, Jijoca, Jericoacoara, Preá e Barrinha: veículos, capacidade e reserva.',
    },
    en: {
      title: 'Transfers to Jericoacoara | Use Guide',
      description:
        'Transfers between Fortaleza, Jijoca, Jericoacoara, Preá and Barrinha: vehicles, capacity and booking.',
    },
    fr: {
      title: 'Transferts à Jericoacoara | Use Guide',
      description:
        'Transferts entre Fortaleza, Jijoca, Jericoacoara, Preá et Barrinha : véhicules, capacité et réservation.',
    },
  },
  rentals: {
    'pt-BR': {
      title: 'Aluguéis em Jericoacoara | Use Guide',
      description:
        'Aluguel de quadriciclos, buggies, bicicletas e equipamentos em Jericoacoara e região.',
    },
    en: {
      title: 'Rentals in Jericoacoara | Use Guide',
      description: 'Rent ATVs, buggies, bikes and gear in Jericoacoara and the region.',
    },
    fr: {
      title: 'Locations à Jericoacoara | Use Guide',
      description:
        'Location de quads, buggys, vélos et équipements à Jericoacoara et dans la région.',
    },
  },
  stays: {
    'pt-BR': {
      title: 'Melhores Hospedagens & Pousadas | Use Guide',
      description:
        'Seleção curada das melhores pousadas, hotéis boutique e resorts à beira-mar em Jeri, Preá e Barrinha.',
    },
    en: {
      title: 'Best Stays & Inns | Use Guide',
      description:
        'A curated selection of the best inns, boutique hotels and beachfront resorts in Jeri, Preá and Barrinha.',
    },
    fr: {
      title: 'Meilleurs Hébergements | Use Guide',
      description:
        'Une sélection des meilleures pousadas, hôtels boutique et resorts en bord de mer à Jeri, Preá et Barrinha.',
    },
  },
  restaurants: {
    'pt-BR': {
      title: 'Sabores Locais & Gastronomia | Use Guide',
      description:
        'Descubra os melhores restaurantes, bares de praia, frutos do mar frescos e alta gastronomia de Jeri e Preá.',
    },
    en: {
      title: 'Local Flavors & Dining | Use Guide',
      description:
        'The best restaurants, beach bars, fresh seafood and fine dining in Jeri and Preá.',
    },
    fr: {
      title: 'Saveurs Locales & Gastronomie | Use Guide',
      description:
        'Les meilleurs restaurants, bars de plage, fruits de mer frais et la haute gastronomie de Jeri et Preá.',
    },
  },
  attractions: {
    'pt-BR': {
      title: 'Atrações & Pontos Turísticos | Use Guide',
      description:
        'Pedra Furada, Duna do Pôr do Sol, Lagoas e os cartões-postais mais famosos do Parque Nacional de Jericoacoara.',
    },
    en: {
      title: 'Attractions & Landmarks | Use Guide',
      description:
        'Pedra Furada, Sunset Dune, the lagoons and the most famous postcards of Jericoacoara National Park.',
    },
    fr: {
      title: 'Attractions & Sites Touristiques | Use Guide',
      description:
        'Pedra Furada, la Dune du Coucher de Soleil, les lagunes et les cartes postales du Parc National de Jericoacoara.',
    },
  },
  guide: {
    'pt-BR': {
      title: 'Guia Prático & Dicas Úteis | Use Guide',
      description:
        'Tudo o que você precisa saber: taxa de turismo, como chegar, melhor época, traslados e dicas essenciais.',
    },
    en: {
      title: 'Practical Guide & Tips | Use Guide',
      description:
        'Everything you need to know: tourism fee, how to get there, best season, transfers and essential tips.',
    },
    fr: {
      title: 'Guide Pratique & Conseils | Use Guide',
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
    title: 'Destinos: Jericoacoara e região | Use Guide',
    description:
      'Escolha o destino e veja passeios, eventos, hospedagem, restaurantes, translados e aluguéis do lugar, com avaliações verificadas e reserva pelo app.',
  },
  en: {
    title: 'Destinations: Jericoacoara and nearby | Use Guide',
    description:
      'Choose a destination and see its tours, events, stays, restaurants, transfers and rentals, with verified reviews and booking in the app.',
  },
  fr: {
    title: 'Destinations : Jericoacoara et ses environs | Use Guide',
    description:
      'Choisissez une destination et découvrez ses excursions, événements, hébergements, restaurants, transferts et locations, avec des avis vérifiés et la réservation dans l’app.',
  },
};
