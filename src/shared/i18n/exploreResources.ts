// Explorar v3 (D37): vitrine, abas Experiências e Serviços, destinos e cartão de vitrine.
export interface ExploreTranslation {
  destinations: {
    title: string;
    /** Abertura da lista "Ver todos" (D37). */
    indexHint: string;
    jericoacoara: {
      tagline: string;
      description: string;
    };
    prea: {
      tagline: string;
      description: string;
    };
    barrinha: {
      tagline: string;
      description: string;
    };
  };
  destination: {
    kicker: string;
    tripTitle: string;
    howToGetThere: string;
    whereToStay: string;
    whatToDo: string;
    whereToEat: string;
    transfers_zero: string;
    transfers_one: string;
    transfers_other: string;
    stays_zero: string;
    stays_one: string;
    stays_other: string;
    experiences_zero: string;
    experiences_one: string;
    experiences_other: string;
    restaurants_zero: string;
    restaurants_one: string;
    restaurants_other: string;
    /** Preposição por destino (context do i18next): "no Preá", "na Barrinha de Baixo". */
    experiencesIn: string;
    experiencesIn_prea: string;
    experiencesIn_barrinha: string;
    servicesIn: string;
    servicesIn_prea: string;
    servicesIn_barrinha: string;
    tipsIn: string;
    tipsIn_prea: string;
    tipsIn_barrinha: string;
    notFound: string;
    notFoundHint: string;
    back: string;
  };
  context: {
    all: string;
    choose: string;
    options_zero: string;
    options_one: string;
    options_other: string;
  };
  trip: {
    question: string;
    question_prea: string;
    question_barrinha: string;
    hint: string;
    chooseDates: string;
    alreadyHere: string;
    alreadyHere_prea: string;
    alreadyHere_barrinha: string;
    justLooking: string;
    arrival: string;
    departure: string;
    saveDates: string;
    datesChip: string;
    hereChip: string;
    hereChip_prea: string;
    hereChip_barrinha: string;
    change: string;
    deviceOnly: string;
    invalidRange: string;
  };
  loadError: string;
  offline: {
    /** Sem internet e nada carregado ainda. */
    waiting: string;
    /** Sem internet, com o que já foi carregado na tela. */
    stale: string;
  };
  tabs: { empty: string };
  sections: {
    seeAll: string;
    /** "Ver todas" quando a seção é de palavra feminina (experiências, atrações, dicas). */
    seeAll_female: string;
    /** Carrossel misto da Explorar: os mais bem avaliados e as vagas pagas (D37). */
    highlights: string;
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
    /** Depois do preço: a forma de pagar dele e que as taxas já estão somadas (D57). */
    priceWithFees: { pix: string; card: string };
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
  destinations: {
    title: 'Destinos',
    indexHint: 'Escolha um destino para ver o que fazer, onde ficar e onde comer.',
    jericoacoara: {
      tagline: 'Dunas, lagoas e pôr do sol',
      description: 'Vila de praia com dunas, lagoas de água doce e vento quase o ano todo.',
    },
    prea: {
      tagline: 'Capital do kite',
      description: 'Praia de vento forte e mar raso, ponto de encontro de quem pratica kitesurf.',
    },
    barrinha: {
      tagline: 'Rio, mangue e sossego',
      description:
        'Vilarejo tranquilo onde o rio encontra o mar, com mangue e barcos de pescadores.',
    },
  },
  destination: {
    kicker: 'Destino · Ceará',
    tripTitle: 'Sua viagem completa',
    howToGetThere: 'Como chegar',
    whereToStay: 'Onde ficar',
    whatToDo: 'O que fazer',
    whereToEat: 'Onde comer',
    transfers_zero: 'Nenhum translado',
    transfers_one: '{{count}} translado',
    transfers_other: '{{count}} translados',
    stays_zero: 'Nenhuma hospedagem',
    stays_one: '{{count}} hospedagem',
    stays_other: '{{count}} hospedagens',
    experiences_zero: 'Nenhuma experiência',
    experiences_one: '{{count}} experiência',
    experiences_other: '{{count}} experiências',
    restaurants_zero: 'Nenhum restaurante',
    restaurants_one: '{{count}} restaurante',
    restaurants_other: '{{count}} restaurantes',
    experiencesIn: 'Experiências em {{name}}',
    experiencesIn_prea: 'Experiências no {{name}}',
    experiencesIn_barrinha: 'Experiências na {{name}}',
    servicesIn: 'Serviços em {{name}}',
    servicesIn_prea: 'Serviços no {{name}}',
    servicesIn_barrinha: 'Serviços na {{name}}',
    tipsIn: 'Dicas para {{name}}',
    tipsIn_prea: 'Dicas para o {{name}}',
    tipsIn_barrinha: 'Dicas para a {{name}}',
    notFound: 'Destino não encontrado.',
    notFoundHint: 'Ele pode ter mudado de endereço. Veja os destinos na Explorar.',
    back: 'Voltar para Explorar',
  },
  context: {
    all: 'Todos os destinos',
    choose: 'Escolher destino',
    options_zero: 'Nenhuma opção',
    options_one: '{{count}} opção',
    options_other: '{{count}} opções',
  },
  trip: {
    question: 'Quando você vem a {{name}}?',
    question_prea: 'Quando você vem ao {{name}}?',
    question_barrinha: 'Quando você vem à {{name}}?',
    hint: 'Com as datas, mostramos o que acontece nos seus dias e o que reservar antes.',
    chooseDates: 'Escolher datas',
    alreadyHere: 'Já estou em {{name}}',
    alreadyHere_prea: 'Já estou no {{name}}',
    alreadyHere_barrinha: 'Já estou na {{name}}',
    justLooking: 'Só estou olhando',
    arrival: 'Chegada',
    departure: 'Saída',
    saveDates: 'Salvar datas',
    datesChip: 'Sua viagem: {{range}}',
    hereChip: 'Você está em {{name}}',
    hereChip_prea: 'Você está no {{name}}',
    hereChip_barrinha: 'Você está na {{name}}',
    change: 'Alterar',
    deviceOnly: 'Fica só neste aparelho; o Use Guide não recebe.',
    invalidRange: 'A saída precisa ser depois da chegada.',
  },
  sections: {
    seeAll: 'Ver todos',
    seeAll_female: 'Ver todas',
    highlights: 'Em destaque',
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
    priceWithFees: { pix: 'no Pix, com as taxas', card: 'no cartão, com as taxas' },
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
  loadError: 'Não foi possível carregar as opções agora.',
  offline: {
    waiting: 'As opções aparecem assim que a conexão voltar.',
    stale: 'Sem internet. Você está vendo o que já foi carregado.',
  },
  tabs: {
    empty: 'Nada por aqui ainda. Volte logo, sempre entram anúncios novos.',
  },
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
