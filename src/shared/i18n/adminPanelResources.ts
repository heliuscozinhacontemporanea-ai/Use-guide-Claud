/** Textos do cabeçalho e das abas do painel admin. pt-BR é a fonte. */
type Tabs = {
  reports: string;
  partners: string;
  items: string;
  events: string;
  plans: string;
  notifications: string;
};

/** Aba "Guia local": anúncios e dicas no editor do parceiro (escolhas da F4). */
type Guide = {
  newTip: string;
  newListing: string;
  filtersLabel: string;
  filters: { all: string; useguide: string; partners: string; tips: string };
  tags: { draft: string; useguide: string; partner: string; tip: string; paused: string };
  empty: string;
  loading: string;
  loadError: string;
  retry: string;
  newTitle: string;
  editorTitle: string;
  newLater: string;
  created: string;
  phoneTitle: string;
  ownerUseGuide: string;
  ownerPartner: string;
  unknownName: string;
  adminOnly: string;
  seal: string;
  publish: string;
  publishHint: string;
  editLater: string;
  pause: string;
  resume: string;
  paused: string;
  resumed: string;
  pauseFailed: string;
  listingError: string;
};

type Tip = {
  newTitle: string;
  editTitle: string;
  title: string;
  titlePlaceholder: string;
  text: string;
  textPlaceholder: string;
  region: string;
  photos: string;
  note: string;
  publish: string;
  save: string;
  published: string;
  saved: string;
  failed: string;
  invalid: string;
  delete: string;
  deleteTitle: string;
  deleteMessage: string;
  deleted: string;
  deleteFailed: string;
};

export interface AdminPanelTranslation {
  title: string;
  back: string;
  tabsLabel: string;
  save: string;
  tabs: Tabs;
  guide: Guide;
  tip: Tip;
  destinations: {
    open: string;
    title: string;
    intro: string;
    defaultPhoto: string;
    customPhoto: string;
    change: string;
    reset: string;
    saving: string;
    saved: string;
    resetDone: string;
    failed: string;
  };
  events: {
    new: string;
    loading: string;
    loadError: string;
    empty: string;
    ownerUseGuide: string;
    ownerPartner: string;
  };
  /** Aba "Parceiros" (B32): português igual ao da tela; en e fr novos. */
  partners: {
    title: string;
    subtitle: string;
    ownerLine: string;
    listings_one: string;
    listings_other: string;
    statusActive: string;
    statusSuspended: string;
    reactivate: string;
    suspend: string;
    delete: string;
    empty: string;
  };
  stats: {
    users: string;
    items: string;
    events: string;
    reviews: string;
    byCategory: string;
    byRegion: string;
    share: string;
    satisfaction: string;
    satisfactionHint_one: string;
    satisfactionHint_other: string;
  };
}

export const adminPanelPtBR: AdminPanelTranslation = {
  partners: {
    title: 'Gestão de Parceiros',
    subtitle: 'Controle de acessos e estabelecimentos',
    ownerLine: '{{name}} · {{email}}',
    listings_one: '{{count}} cadastro',
    listings_other: '{{count}} cadastros',
    statusActive: 'Cadastro Ativo',
    statusSuspended: 'Suspenso',
    reactivate: 'Reativar',
    suspend: 'Suspender',
    delete: 'Excluir parceiro {{name}}',
    empty: 'Nenhum parceiro cadastrado',
  },
  stats: {
    users: 'Usuários',
    items: 'Anúncios no guia',
    events: 'Eventos',
    reviews: 'Avaliações',
    byCategory: 'Por categoria',
    byRegion: 'Por região',
    share: '{{count}} ({{percent}})',
    satisfaction: 'Nota média',
    satisfactionHint_one:
      'Com base em {{count}} avaliação enviada pelas pessoas que usaram o guia.',
    satisfactionHint_other:
      'Com base em {{count}} avaliações enviadas pelas pessoas que usaram o guia.',
  },
  title: 'Painel admin',
  back: 'Voltar para o início',
  tabsLabel: 'Seções do painel admin',
  save: 'Salvar',
  tabs: {
    reports: 'Relatórios',
    partners: 'Parceiros',
    items: 'Guia local',
    events: 'Agenda',
    plans: 'Planos',
    notifications: 'Avisos',
  },
  guide: {
    newTip: 'Nova dica',
    newListing: 'Novo anúncio',
    filtersLabel: 'Filtrar o guia',
    filters: { all: 'Todos', useguide: 'Do Use Guide', partners: 'De parceiros', tips: 'Dicas' },
    tags: {
      draft: 'Rascunho',
      useguide: 'Use Guide',
      partner: 'Parceiro',
      tip: 'Dica',
      paused: 'Pausado',
    },
    empty: 'Nada nesta lista.',
    loading: 'Carregando o guia…',
    loadError: 'Não foi possível carregar o guia.',
    retry: 'Tentar de novo',
    newTitle: 'Novo anúncio',
    editorTitle: 'Editar anúncio',
    newLater:
      'O anúncio fica com o Use Guide e nasce como rascunho. O resto você completa nos blocos.',
    created: 'Rascunho criado. Complete os blocos e publique.',
    phoneTitle: 'WhatsApp do lugar',
    ownerUseGuide: 'Dono: <b>Use Guide</b>. Não vende pelo app.',
    ownerPartner:
      'Anúncio de parceiro: <b>{{name}}</b>. As mudanças do admin ficam no registro de auditoria.',
    unknownName: 'conta sem nome',
    adminOnly: 'Só o admin',
    seal: 'Selo de verificado',
    publish: 'Publicar no guia',
    editLater: 'Você pode editar tudo depois, no Guia local.',
    publishHint: 'Para publicar: nome, cidade, região e 1 foto.',
    pause: 'Pausar no guia',
    resume: 'Voltar ao guia',
    paused: 'Anúncio pausado no guia.',
    resumed: 'Anúncio de volta ao guia.',
    pauseFailed: 'Não foi possível mudar agora. Tente de novo.',
    listingError: 'Não foi possível abrir o anúncio.',
  },
  destinations: {
    open: 'Destinos',
    title: 'Destinos',
    intro:
      'Foto dos cartões de Destinos na Explorar e da página de cada destino. Sem troca, vale a foto padrão, com crédito em Sobre › Licenças.',
    defaultPhoto: 'Foto padrão',
    customPhoto: 'Foto trocada pelo admin',
    change: 'Trocar foto',
    reset: 'Usar a foto padrão',
    saving: 'Salvando…',
    saved: 'Foto do destino salva.',
    resetDone: 'O destino voltou para a foto padrão.',
    failed: 'Não foi possível salvar a foto. Tente de novo.',
  },
  events: {
    new: 'Novo evento',
    loading: 'Carregando a agenda…',
    loadError: 'Não foi possível carregar a agenda.',
    empty: 'Nenhum evento ainda.',
    ownerUseGuide: 'Dono: <b>Use Guide</b>. Evento informativo: não vende ingresso pelo app.',
    ownerPartner: 'Evento de parceiro. As mudanças do admin ficam no registro de auditoria.',
  },
  tip: {
    newTitle: 'Nova dica',
    editTitle: 'Editar dica',
    title: 'Título',
    titlePlaceholder: 'Ex.: Pôr do sol na Duna',
    text: 'Texto',
    textPlaceholder: 'O que vale saber antes de ir',
    region: 'Região',
    photos: 'Fotos',
    note: 'Dica não tem dono: é conteúdo do Use Guide e vai para o guia ao salvar.',
    publish: 'Publicar',
    save: 'Salvar',
    published: 'Dica publicada.',
    saved: 'Dica salva.',
    failed: 'Não foi possível salvar a dica. Tente de novo.',
    invalid: 'Preencha o título, o texto e pelo menos 1 foto.',
    delete: 'Excluir dica',
    deleteTitle: 'Excluir {{name}}?',
    deleteMessage: 'A dica sai do guia e não pode ser recuperada.',
    deleted: 'Dica excluída.',
    deleteFailed: 'Não foi possível excluir a dica. Tente de novo.',
  },
};
