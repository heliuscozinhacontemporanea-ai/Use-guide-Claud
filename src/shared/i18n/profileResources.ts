/** Textos do perfil (menu lateral com login) e de Minhas avaliações. pt-BR é a fonte. */
export interface ProfileTranslation {
  memberSince: string;
  next: string;
  nextTickets_one: string;
  nextTickets_other: string;
  nextParticipants_one: string;
  nextParticipants_other: string;
  /** Selo do "Próximo" quando é no mesmo dia, na hora do lugar (D37). */
  today: string;
  tiles: { tickets: string; bookings: string; favorites: string; reviews: string };
  /** Linha de cada atalho; `<b>` destaca o número. */
  summary: {
    tickets_one: string;
    tickets_other: string;
    bookings_one: string;
    bookings_other: string;
    favorites_one: string;
    favorites_other: string;
    reviews_one: string;
    reviews_other: string;
    /** Mais avaliações do que a primeira página: "20+ feitas". */
    reviewsMore: string;
    /** Ingressos ou reservas no dia (D37): "1 hoje" e "1 hoje · mais 2". */
    today: string;
    todayAndLater: string;
  };
  account: string;
  partnerProgram: string;
  partnerCard: { title: string; text: string };
  /** Nome da conta nova pelo Google quando a conta Google não tem nome (B77). */
  defaultName: { first: string; last: string };
  logout: string;
}

export interface MyReviewsTranslation {
  title: string;
  loading: string;
  empty: string;
  loadMore: string;
  verified: string;
  stars: string;
  rateWith_one: string;
  rateWith_other: string;
  partnerResponse: string;
  unknownPlace: string;
  moreOptions: string;
  edit: string;
  delete: string;
  deleteTitle: string;
  deleteMessage: string;
  deleted: string;
  editTitle: string;
  ratingLabel: string;
  commentLabel: string;
  commentRequired: string;
  commentTooLong: string;
  ratingRequired: string;
  save: string;
  saving: string;
  saved: string;
  errors: { load: string; delete: string; save: string };
}

export const profilePtBR: ProfileTranslation = {
  memberSince: 'No Use Guide desde {{date}}',
  next: 'Próximo',
  today: 'Hoje',
  nextTickets_one: '{{count}} ingresso',
  nextTickets_other: '{{count}} ingressos',
  nextParticipants_one: '{{count}} participante',
  nextParticipants_other: '{{count}} participantes',
  tiles: {
    tickets: 'Ingressos',
    bookings: 'Reservas',
    favorites: 'Favoritos',
    reviews: 'Avaliações',
  },
  summary: {
    tickets_one: '<b>{{count}}</b> próximo',
    tickets_other: '<b>{{count}}</b> próximos',
    bookings_one: '<b>{{count}}</b> próxima',
    bookings_other: '<b>{{count}}</b> próximas',
    favorites_one: '<b>{{count}}</b> salvo',
    favorites_other: '<b>{{count}}</b> salvos',
    reviews_one: '<b>{{count}}</b> feita',
    reviews_other: '<b>{{count}}</b> feitas',
    reviewsMore: '<b>{{value}}+</b> feitas',
    today: '<b>{{today}}</b> hoje',
    todayAndLater: '<b>{{today}}</b> hoje · mais {{later}}',
  },
  account: 'Minha conta',
  partnerProgram: 'Seja parceiro',
  partnerCard: { title: 'Tem um negócio?', text: 'Anuncie no Use Guide' },
  defaultName: { first: 'Novo', last: 'Usuário' },
  logout: 'Sair da conta',
};

export const myReviewsPtBR: MyReviewsTranslation = {
  title: 'Minhas avaliações',
  loading: 'Carregando suas avaliações…',
  empty: 'Você ainda não avaliou nenhum lugar.',
  loadMore: 'Ver mais',
  verified: 'Experiência verificada',
  stars: '{{value}} de 5 estrelas',
  rateWith_one: 'Dar {{count}} estrela',
  rateWith_other: 'Dar {{count}} estrelas',
  partnerResponse: 'Resposta do estabelecimento',
  unknownPlace: 'Lugar fora do guia',
  moreOptions: 'Mais opções',
  edit: 'Editar',
  delete: 'Excluir',
  deleteTitle: 'Excluir esta avaliação?',
  deleteMessage: 'A ação é definitiva e não poderá ser recuperada.',
  deleted: 'Avaliação excluída.',
  editTitle: 'Editar avaliação',
  ratingLabel: 'Sua nota',
  commentLabel: 'Comentário',
  commentRequired: 'Escreva um comentário sobre sua experiência.',
  commentTooLong: 'O comentário pode ter no máximo 500 caracteres.',
  ratingRequired: 'Escolha uma nota.',
  save: 'Salvar',
  saving: 'Salvando…',
  saved: 'Avaliação atualizada.',
  errors: {
    load: 'Não foi possível carregar suas avaliações.',
    delete: 'Não foi possível excluir a avaliação.',
    save: 'Não foi possível salvar a avaliação.',
  },
};
