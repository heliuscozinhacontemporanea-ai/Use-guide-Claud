// Explorar v3 (D37): vitrine, abas Experiências e Serviços, destinos e cartão de vitrine.
export interface ExploreTranslation {
  tabs: { empty: string };
  sections: {
    seeAll: string;
    events: string;
    tours: string;
    restaurants: string;
    stays: string;
    attractions: string;
    transfers: string;
    rentals: string;
    tips: string;
  };
  card: {
    sponsored: string;
    sponsoredTitle: string;
    sponsoredBody: string;
    sponsoredOk: string;
    newListing: string;
    fromPrice: string;
    fromPricePerson: string;
    fromPriceGroup: string;
    fromPriceVehicle: string;
    fromPriceHour: string;
    feeIncluded: string;
    freeEntry: string;
    freeCancelHours: string;
    freeCancelDays_one: string;
    freeCancelDays_other: string;
    hours: string;
    hoursMinutes: string;
    minutes: string;
    breakfast: string;
    openNow: string;
  };
  search: {
    label: string;
    destination: string;
    tours: string;
    events: string;
    stays: string;
    restaurants: string;
    transfers: string;
    rentals: string;
  };
}

export const explorePtBR: ExploreTranslation = {
  sections: {
    seeAll: 'Ver todos',
    events: 'Próximos eventos',
    tours: 'Passeios',
    restaurants: 'Onde comer',
    stays: 'Onde ficar',
    attractions: 'Atrações',
    transfers: 'Translados',
    rentals: 'Aluguéis',
    tips: 'Dicas',
  },
  card: {
    sponsored: 'Patrocinado',
    sponsoredTitle: 'Anúncio patrocinado',
    sponsoredBody:
      'Este estabelecimento pagou pelo espaço, pelo plano Use Guide Verificado. A ordem dos outros resultados continua a de sempre, e pagar não muda nota, avaliações nem preço.',
    sponsoredOk: 'Entendi',
    newListing: 'Novo no Use Guide',
    fromPrice: 'a partir de <b>{{price}}</b>',
    fromPricePerson: 'a partir de <b>{{price}}</b> por pessoa',
    fromPriceGroup: 'a partir de <b>{{price}}</b> por grupo',
    fromPriceVehicle: 'a partir de <b>{{price}}</b> por veículo',
    fromPriceHour: 'a partir de <b>{{price}}</b> por hora',
    feeIncluded: 'taxa de serviço inclusa',
    freeEntry: 'Entrada grátis',
    freeCancelHours: 'Cancelamento grátis até {{count}} h antes',
    freeCancelDays_one: 'Cancelamento grátis até {{count}} dia antes',
    freeCancelDays_other: 'Cancelamento grátis até {{count}} dias antes',
    hours: '{{count}} h',
    hoursMinutes: '{{hours}} h {{minutes}} min',
    minutes: '{{count}} min',
    breakfast: 'Café da manhã incluso',
    openNow: 'Aberto agora · fecha às {{time}}',
  },
  tabs: { empty: 'Nada por aqui ainda. Volte logo, sempre entram anúncios novos.' },
  search: {
    label: 'Buscar',
    destination: 'Para onde você vai?',
    tours: 'Buscar passeios',
    events: 'Buscar eventos',
    stays: 'Buscar hospedagem',
    restaurants: 'Buscar restaurantes',
    transfers: 'Buscar translados',
    rentals: 'Buscar aluguéis',
  },
};
