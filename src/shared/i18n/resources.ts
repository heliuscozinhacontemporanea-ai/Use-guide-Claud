import { type AccountTranslation, accountPtBR } from './accountResources';
import { type AdminFinanceTranslation, adminFinancePtBR } from './adminFinanceResources';
import { type AdminPanelTranslation, adminPanelPtBR } from './adminPanelResources';
import { type AppAboutTranslation, appAboutPtBR } from './appAboutResources';
import { type ArrivalNoticeTranslation, arrivalNoticePtBR } from './arrivalNoticeResources';
import { type AuthTranslation, authPtBR } from './authResources';
import { type BookingsTranslation, bookingsPtBR } from './bookingsResources';
import { type CourtesyTranslation, courtesyPtBR } from './courtesyResources';
import {
  type EmailVerificationTranslation,
  emailVerificationPtBR,
} from './emailVerificationResources';
import { type EventSessionsTranslation, eventSessionsPtBR } from './eventSessionsResources';
import { type FleetTranslation, fleetPtBR } from './fleetResources';
import { type GateModeTranslation, gateModePtBR } from './gateModeResources';
import { type GateStaffTranslation, gateStaffPtBR } from './gateStaffResources';
import { type HelpTranslation, helpPtBR } from './helpResources';
import { type InsightsTranslation, insightsPtBR } from './insightsResources';
import { type LegalTranslation, legalPtBR } from './legalResources';
import { type ListingDetailTranslation, listingDetailPtBR } from './listingDetailResources';
import { type ListingPlanTranslation, listingPlanPtBR } from './listingPlanResources';
import { type NotifyTranslation, notifyPtBR } from './notifyResources';
import {
  type PartnerAddSegmentTranslation,
  partnerAddSegmentPtBR,
} from './partnerAddSegmentResources';
import { type PartnerAgoraTranslation, partnerAgoraPtBR } from './partnerAgoraResources';
import { type PartnerCatalogTranslation, partnerCatalogPtBR } from './partnerCatalogResources';
import { type PartnerEarningsTranslation, partnerEarningsPtBR } from './partnerEarningsResources';
import {
  type PartnerFirstStepsTranslation,
  partnerFirstStepsPtBR,
} from './partnerFirstStepsResources';
import { type PartnerGuideTranslation, partnerGuidePtBR } from './partnerGuideResources';
import { type PartnerPanelTranslation, partnerPanelPtBR } from './partnerPanelResources';
import { type PartnerSignupTranslation, partnerSignupPtBR } from './partnerSignupResources';
import { type PartnersTranslation, partnersPtBR } from './partnersResources';
import { type PartnerTourTranslation, partnerTourPtBR } from './partnerTourResources';
import { type PaymentAccountsTranslation, paymentAccountsPtBR } from './paymentAccountsResources';
import { type PlaceTimeTranslation, placeTimePtBR } from './placeTimeResources';
import { type SearchTranslation, searchPtBR } from './searchResources';
import {
  type MyReviewsTranslation,
  myReviewsPtBR,
  type ProfileTranslation,
  profilePtBR,
} from './profileResources';
import { type PromoCodeTranslation, promoCodePtBR } from './promoCodeResources';
import { type PromoterTranslation, promoterPtBR } from './promoterResources';
import { type CheckoutTranslation, checkoutPtBR } from './checkoutResources';
import { type PurchaseOutcomeTranslation, purchaseOutcomePtBR } from './purchaseOutcomeResources';
import { type PurchasesTranslation, purchasesPtBR } from './purchasesResources';
import { type ReceivablesTranslation, receivablesPtBR } from './receivablesResources';
import { type ReviewReportsTranslation, reviewReportsPtBR } from './reviewReportsResources';
import { type ReviewsUiTranslation, reviewsUiPtBR } from './reviewsUiResources';
import { type DisputesTranslation, disputesPtBR } from './disputesResources';
import { type RefundRecoveryTranslation, refundRecoveryPtBR } from './refundRecoveryResources';
import { type SaleClaimsTranslation, saleClaimsPtBR } from './saleClaimsResources';
import { type SupportCasesTranslation, supportCasesPtBR } from './supportCasesResources';
import { type SalesPolicyTranslation, salesPolicyPtBR } from './salesPolicyResources';
import { type ServiceProofTranslation, serviceProofPtBR } from './serviceProofResources';
import { type TicketCheckoutTranslation, ticketCheckoutPtBR } from './ticketCheckoutResources';
import { type TicketErrorsTranslation, ticketErrorsPtBR } from './ticketErrorsResources';
import { type TicketGateTranslation, ticketGatePtBR } from './ticketGateResources';
import { type TicketLotsTranslation, ticketLotsPtBR } from './ticketLotsResources';
import { type TicketManagerTranslation, ticketManagerPtBR } from './ticketManagerResources';
import { type TicketSessionsTranslation, ticketSessionsPtBR } from './ticketSessionsResources';
import { type TicketWalletTranslation, ticketWalletPtBR } from './ticketWalletResources';
import { type UsernameTranslation, usernamePtBR } from './usernameResources';
import { type ClaimTranslation, claimPtBR } from './claimResources';
import { type VerificationTranslation, verificationPtBR } from './verificationResources';
import { type WindTranslation, windPtBR } from './windResources';
import { type ExploreTranslation, explorePtBR } from './exploreResources';

export interface TranslationResource {
  bookings: BookingsTranslation;
  insights: InsightsTranslation;
  listingPlan: ListingPlanTranslation;
  partners: PartnersTranslation;
  paymentAccounts: PaymentAccountsTranslation;
  receivables: ReceivablesTranslation;
  refundRecovery: RefundRecoveryTranslation;
  disputes: DisputesTranslation;
  saleClaims: SaleClaimsTranslation;
  supportCases: SupportCasesTranslation;
  purchases: PurchasesTranslation;
  checkout: CheckoutTranslation;
  purchaseOutcome: PurchaseOutcomeTranslation;
  profile: ProfileTranslation;
  account: AccountTranslation;
  myReviews: MyReviewsTranslation;
  reviewReports: ReviewReportsTranslation;
  adminPanel: AdminPanelTranslation;
  serviceProof: ServiceProofTranslation;
  adminFinance: AdminFinanceTranslation;
  ticketSessions: TicketSessionsTranslation;
  salesPolicy: SalesPolicyTranslation;
  ticketCheckout: TicketCheckoutTranslation;
  ticketWallet: TicketWalletTranslation;
  ticketGate: TicketGateTranslation;
  username: UsernameTranslation;
  claims: ClaimTranslation;
  appAbout: AppAboutTranslation;
  notify: NotifyTranslation;
  help: HelpTranslation;
  eventSessions: EventSessionsTranslation;
  gateStaff: GateStaffTranslation;
  ticketLots: TicketLotsTranslation;
  ticketManager: TicketManagerTranslation;
  placeTime: PlaceTimeTranslation;
  search: SearchTranslation;
  gateMode: GateModeTranslation;
  partnerPanel: PartnerPanelTranslation;
  partnerCatalog: PartnerCatalogTranslation;
  partnerEarnings: PartnerEarningsTranslation;
  partnerFirstSteps: PartnerFirstStepsTranslation;
  partnerGuide: PartnerGuideTranslation;
  partnerAddSegment: PartnerAddSegmentTranslation;
  listingDetail: ListingDetailTranslation;
  auth: AuthTranslation;
  wind: WindTranslation;
  explore: ExploreTranslation;
  reviewsUi: ReviewsUiTranslation;
  partnerSignup: PartnerSignupTranslation;
  partnerAgora: PartnerAgoraTranslation;
  courtesy: CourtesyTranslation;
  promoters: PromoterTranslation;
  promoCodes: PromoCodeTranslation;
  partnerTour: PartnerTourTranslation;
  arrivalNotice: ArrivalNoticeTranslation;
  fleet: FleetTranslation;
  legal: LegalTranslation;
  verification: VerificationTranslation;
  emailVerification: EmailVerificationTranslation;
  common: {
    language: string;
    loading: string;
    cancel: string;
    confirm: string;
    close: string;
    /** Nome da área de avisos para o leitor de tela (B66). */
    notificationsArea: string;
    retry: string;
    /** Título do estado sem internet (DESIGN.md §8). */
    offline: string;
    /** Botão de compartilhar (`ShareButton`). */
    share: { action: string; message: string; copied: string; copyFailed: string };
    /** Campo de telefone com DDI (`PhoneInputField`). */
    phone: {
      countryCode: string;
      chooseCountry: string;
      /** Item da lista de países: nome no idioma ativo e o DDI. */
      countryOption: string;
      placeholder: string;
      required: string;
      invalid: string;
    };
    /** Selo "Use Guide Verificado" explicado ao toque (D11). */
    seal: {
      label: string;
      title: string;
      explanation: string;
    };
    /** Vaga paga identificada como tal (D11, CDC art. 36). */
    locales: {
      ptBR: string;
      en: string;
      fr: string;
    };
  };
  header: {
    openMenu: string;
    closeMenu: string;
    openSearch: string;
    openManagementPanel: string;
    openMyPanel: string;
    back: string;
  };
  menu: {
    closeMenu: string;
    /** Título da primeira tela da folha do perfil (D33). */
    profileTitle: string;
    changeProfilePhoto: string;
    uploadingPhoto: string;
    userFallback: string;
    signInOrRegister: string;
    partnerInvite: string;
    continueEmail: string;
    orUse: string;
    continueGoogle: string;
    managementPanel: string;
    myPanel: string;
    authErrors: { popupBlocked: string; unauthorizedDomain: string; generic: string };
  };
  navigation: {
    label: string;
    explore: string;
    experiences: string;
    services: string;
    allExperiences: string;
    allServices: string;
    events: string;
    tours: string;
    transfers: string;
    rentals: string;
    accommodations: string;
    restaurants: string;
    attractions: string;
    tips: string;
  };
  errors: {
    ticketing: TicketErrorsTranslation;
    appCheck: { APP_CHECK_REQUIRED: string; APP_CHECK_INVALID: string };
    media: {
      IMAGE_TOO_LARGE: string;
      INVALID_IMAGE: string;
      UPLOAD_FAILED: string;
      STORAGE_UNAVAILABLE: string;
    };
    payment: {
      SUBSCRIPTION_ALREADY_ACTIVE: string;
      SUBSCRIPTION_NOT_FOUND: string;
      PLAN_INACTIVE: string;
      VALIDATION_ERROR: string;
      FORBIDDEN: string;
      BILLING_UNAVAILABLE: string;
      PAYMENT_FAILED: string;
      NOT_FOUND: string;
      LISTING_PENDING_VERIFICATION: string;
      PLAN_ALREADY_ACTIVE: string;
      PARTNER_SUSPENDED: string;
      SUBSCRIPTION_PAST_DUE: string;
    };
  };
  payment: {
    checkout: {
      title: string;
      close: string;
      totalLabel: string;
      retry: string;
      preparing: string;
      processingTitle: string;
      processingDescription: string;
      secureFooter: string;
      methodLegend: string;
      methodSubscription: string;
      methodSubscriptionHint: string;
      methodOneTime: string;
      methodOneTimeHint: string;
      continue: string;
      subscribeButton: string;
      payButton: string;
      trialNotice: string;
      activatingTitle: string;
      activatingDescription: string;
      activationDelayed: string;
      successTitle: string;
      successDescription: string;
      /** Fim do pagamento único (sem assinatura). */
      oneTimeTitle: string;
      oneTimeDescription: string;
    };
    period: {
      monthly: string;
      'semi-annual': string;
      annual: string;
    };
    element: {
      unavailable: string;
      processing: string;
      payNow: string;
      saveCard: string;
      paymentFailed: string;
      confirmFailed: string;
      loading: string;
      loadFailedTitle: string;
      loadFailedBody: string;
      retry: string;
      holdKept: string;
    };
    subscription: {
      title: string;
      loading: string;
      statusActive: string;
      statusTrialing: string;
      statusCancelScheduled: string;
      statusPastDue: string;
      statusCanceled: string;
      statusIncomplete: string;
      manageCard: string;
      cancelRenewal: string;
      resumeRenewal: string;
      confirmCancel: string;
      loadFailed: string;
      retry: string;
      changePeriod: string;
      changeTitle: string;
      changeHint: string;
      changeConfirm: string;
      changeBack: string;
      currentPeriod: string;
      pendingChange: string;
      keepCurrent: string;
    };
  };
  seo: {
    routes: {
      explore: { title: string; description: string };
      experiences: { title: string; description: string };
      services: { title: string; description: string };
      events: { title: string; description: string };
      tours: { title: string; description: string };
      transfers: { title: string; description: string };
      rentals: { title: string; description: string };
      stays: { title: string; description: string };
      restaurants: { title: string; description: string };
      attractions: { title: string; description: string };
      guide: { title: string; description: string };
    };
    /** Anúncio aberto (`?item=`): título e descrição da página. */
    /** Página do destino (D37); `{{name}}` é o nome do lugar. */
    destination: { title: string; description: string };
    /** Lista dos destinos (D37). */
    destinations: { title: string; description: string };
    item: { title: string; description: string };
    admin: { title: string; description: string };
    partners: { title: string; description: string };
  };
  pages: {
    notFoundTitle: string;
    notFoundDescription: string;
    itemUnavailable: string;
    backHome: string;
    checkoutResultMissing: string;
    planPaymentTitle: string;
    planPaymentDescription: string;
    debtPaymentTitle: string;
    debtPaymentDescription: string;
    openPartnerArea: string;
    partnerAreaTitle: string;
    partnerLoginRequired: string;
    signIn: string;
    partnerOnly: string;
    adminAreaTitle: string;
    adminOnly: string;
    partnerProfileNotFound: string;
    partnerProfileLoadError: string;
    partnerSuspendedTitle: string;
    crashTitle: string;
    crashDescription: string;
    crashReload: string;
    partnerSuspended: string;
  };
  localeSuggestion: {
    label: string;
    message: string;
    switch: string;
    keep: string;
  };
  settings: {
    title: string;
    back: string;
    appearance: string;
    language: string;
    support: string;
    about: string;
    theme: { light: string; dark: string; system: string };
    themeDescription: { light: string; dark: string; system: string };
  };
  favorites: {
    title: string;
    add: string;
    remove: string;
    /** Aviso curto ao lado do ♡ do anúncio. */
    saved: string;
    /** ♡ do anúncio sem login. */
    loginPrompt: string;
    loginAction: string;
    emptyTitle: string;
    emptyDescription: string;
    removeItem: string;
  };
}
const ptBR: TranslationResource = {
  bookings: bookingsPtBR,
  insights: insightsPtBR,
  listingPlan: listingPlanPtBR,
  partners: partnersPtBR,
  paymentAccounts: paymentAccountsPtBR,
  receivables: receivablesPtBR,
  refundRecovery: refundRecoveryPtBR,
  disputes: disputesPtBR,
  saleClaims: saleClaimsPtBR,
  supportCases: supportCasesPtBR,
  purchases: purchasesPtBR,
  checkout: checkoutPtBR,
  purchaseOutcome: purchaseOutcomePtBR,
  profile: profilePtBR,
  account: accountPtBR,
  myReviews: myReviewsPtBR,
  reviewReports: reviewReportsPtBR,
  adminPanel: adminPanelPtBR,
  serviceProof: serviceProofPtBR,
  adminFinance: adminFinancePtBR,
  ticketSessions: ticketSessionsPtBR,
  salesPolicy: salesPolicyPtBR,
  ticketCheckout: ticketCheckoutPtBR,
  ticketWallet: ticketWalletPtBR,
  ticketGate: ticketGatePtBR,
  username: usernamePtBR,
  claims: claimPtBR,
  appAbout: appAboutPtBR,
  notify: notifyPtBR,
  help: helpPtBR,
  eventSessions: eventSessionsPtBR,
  gateStaff: gateStaffPtBR,
  ticketLots: ticketLotsPtBR,
  ticketManager: ticketManagerPtBR,
  placeTime: placeTimePtBR,
  search: searchPtBR,
  gateMode: gateModePtBR,
  partnerPanel: partnerPanelPtBR,
  partnerCatalog: partnerCatalogPtBR,
  partnerEarnings: partnerEarningsPtBR,
  partnerFirstSteps: partnerFirstStepsPtBR,
  partnerGuide: partnerGuidePtBR,
  partnerAddSegment: partnerAddSegmentPtBR,
  listingDetail: listingDetailPtBR,
  auth: authPtBR,
  wind: windPtBR,
  explore: explorePtBR,
  reviewsUi: reviewsUiPtBR,
  partnerSignup: partnerSignupPtBR,
  partnerAgora: partnerAgoraPtBR,
  courtesy: courtesyPtBR,
  promoters: promoterPtBR,
  promoCodes: promoCodePtBR,
  partnerTour: partnerTourPtBR,
  arrivalNotice: arrivalNoticePtBR,
  fleet: fleetPtBR,
  legal: legalPtBR,
  verification: verificationPtBR,
  emailVerification: emailVerificationPtBR,
  common: {
    language: 'Idioma',
    loading: 'Carregando…',
    cancel: 'Cancelar',
    retry: 'Tentar de novo',
    offline: 'Sem internet',
    share: {
      action: 'Compartilhar {{name}}',
      message: 'Veja {{name}} no Use Guide',
      copied: 'Link copiado',
      copyFailed: 'Não deu para copiar o link',
    },
    confirm: 'Confirmar',
    close: 'Fechar',
    notificationsArea: 'Avisos',
    phone: {
      countryCode: 'Código do país',
      chooseCountry: 'Escolher o país',
      countryOption: '{{country}} ({{code}})',
      placeholder: 'Telefone',
      required: 'Informe o telefone ou WhatsApp.',
      invalid: 'Confira o DDD e o número do telefone.',
    },
    seal: {
      label: 'Ver o que significa o selo Use Guide Verificado',
      title: 'Use Guide Verificado',
      explanation:
        'Responsável verificado pelo Use Guide · assinante do plano Use Guide Verificado.',
    },
    locales: {
      ptBR: 'Português (Brasil)',
      en: 'English',
      fr: 'Français',
    },
  },
  header: {
    openMenu: 'Abrir menu',
    closeMenu: 'Fechar menu',
    openSearch: 'Abrir busca',
    openManagementPanel: 'Abrir painel de gestão',
    openMyPanel: 'Abrir meu painel',
    back: 'Voltar',
  },
  menu: {
    closeMenu: 'Fechar menu',
    profileTitle: 'Perfil',
    changeProfilePhoto: 'Alterar foto de perfil',
    uploadingPhoto: 'Enviando a foto…',
    userFallback: 'Usuário',
    signInOrRegister: 'Entrar ou criar conta',
    partnerInvite: 'Tem um negócio? <invite>Crie sua conta para anunciar</invite>',
    continueEmail: 'Continuar com e-mail',
    orUse: 'ou',
    continueGoogle: 'Continuar com Google',
    managementPanel: 'Painel de gestão',
    myPanel: 'Meu painel',
    authErrors: {
      popupBlocked: 'O navegador bloqueou a janela do Google. Permita janelas para continuar.',
      unauthorizedDomain: 'Este endereço não está liberado para entrar. Tente pelo app oficial.',
      generic: 'Não foi possível entrar com o Google. Tente de novo ou entre com e-mail e senha.',
    },
  },
  navigation: {
    label: 'Navegação principal',
    explore: 'Explorar',
    experiences: 'Experiências',
    services: 'Serviços',
    allExperiences: 'Todas',
    allServices: 'Todos',
    events: 'Eventos',
    tours: 'Passeios',
    transfers: 'Translados',
    rentals: 'Aluguéis',
    accommodations: 'Hospedagem',
    restaurants: 'Restaurantes',
    attractions: 'Atrações',
    tips: 'Dicas',
  },
  errors: {
    ticketing: ticketErrorsPtBR,
    appCheck: {
      APP_CHECK_REQUIRED:
        'Não foi possível confirmar este aparelho. Recarregue a página e tente de novo.',
      APP_CHECK_INVALID:
        'Não foi possível confirmar este aparelho. Recarregue a página e tente de novo.',
    },
    media: {
      IMAGE_TOO_LARGE: 'A imagem passa de 6 MB. Escolha uma imagem menor.',
      INVALID_IMAGE: 'Formato não suportado. Envie uma imagem JPEG, PNG ou WebP.',
      UPLOAD_FAILED: 'Não foi possível enviar a imagem. Tente de novo.',
      STORAGE_UNAVAILABLE: 'Não foi possível enviar a imagem agora. Tente de novo em instantes.',
    },
    payment: {
      SUBSCRIPTION_ALREADY_ACTIVE: 'Você já tem uma assinatura ativa.',
      SUBSCRIPTION_NOT_FOUND: 'Nenhuma assinatura ativa encontrada.',
      PLAN_INACTIVE: 'Este plano não está disponível no momento.',
      VALIDATION_ERROR: 'Algum dado está incorreto. Confira e tente de novo.',
      FORBIDDEN: 'Conclua seu cadastro de parceiro antes de assinar.',
      BILLING_UNAVAILABLE: 'Pagamentos indisponíveis no momento. Tente de novo em instantes.',
      PAYMENT_FAILED:
        'O pagamento não foi aprovado. Confira os dados ou use outra forma de pagamento.',
      NOT_FOUND: 'Estabelecimento não encontrado.',
      LISTING_PENDING_VERIFICATION:
        'O estabelecimento precisa ser verificado pela equipe antes do plano.',
      PLAN_ALREADY_ACTIVE: 'Este estabelecimento já tem um plano em vigor.',
      PARTNER_SUSPENDED: 'Sua conta está suspensa. Fale com o Suporte, em Configurações.',
      SUBSCRIPTION_PAST_DUE: 'Atualize a forma de pagamento antes de trocar o período.',
    },
  },
  payment: {
    checkout: {
      title: 'Pagamento seguro',
      close: 'Fechar pagamento',
      totalLabel: 'Total',
      retry: 'Tentar de novo',
      preparing: 'Preparando o pagamento…',
      processingTitle: 'Pagamento em processamento',
      processingDescription: 'Aguardando a confirmação do pagamento para ativar seu plano.',
      secureFooter:
        'Pagamento processado pelo Stripe. Os dados do cartão não passam pelo Use Guide.',
      methodLegend: 'Forma de pagamento',
      methodSubscription: 'Cartão, com renovação automática',
      methodSubscriptionHint:
        'Cobrança recorrente no cartão. Cancele quando quiser; o plano vale até o fim do período pago.',
      methodOneTime: 'Pagamento único, por Pix ou cartão',
      methodOneTimeHint:
        'Sem renovação automática. Para continuar com o selo, pague de novo ao fim do período.',
      continue: 'Continuar',
      subscribeButton: 'Assinar por {{amount}} {{period}}',
      payButton: 'Pagar {{amount}}',
      trialNotice:
        'Seu período atual já está pago. Salve o cartão agora; a primeira cobrança acontece quando esse período terminar.',
      activatingTitle: 'Confirmando sua assinatura',
      activatingDescription: 'Confirmando o pagamento. Isso leva alguns segundos.',
      activationDelayed:
        'A confirmação está demorando mais que o normal. Seu plano é ativado assim que o pagamento for confirmado; você pode fechar esta janela.',
      successTitle: 'Assinatura ativa',
      successDescription: 'Seu plano {{plan}} está ativo e renova automaticamente.',
      oneTimeTitle: 'Pagamento confirmado',
      oneTimeDescription: 'Seu plano {{plan}} está ativo, sem renovação automática.',
    },
    period: {
      monthly: 'por mês',
      'semi-annual': 'a cada 6 meses',
      annual: 'por ano',
    },
    element: {
      unavailable: 'Pagamentos online indisponíveis no momento.',
      processing: 'Processando…',
      payNow: 'Pagar agora',
      saveCard: 'Salvar cartão',
      paymentFailed: 'Não foi possível processar o pagamento.',
      confirmFailed: 'Não foi possível confirmar o pagamento.',
      loading: 'Carregando o pagamento…',
      loadFailedTitle: 'Não foi possível carregar o pagamento',
      loadFailedBody: 'Confira a sua conexão com a internet e tente de novo. Nada foi cobrado.',
      retry: 'Tentar de novo',
      holdKept: 'A sua vaga continua guardada até o tempo acabar.',
    },
    subscription: {
      title: 'Assinatura do plano',
      loading: 'Carregando assinatura…',
      statusActive: 'Ativa. Próxima cobrança em {{date}}.',
      statusTrialing: 'Ativa. Primeira cobrança em {{date}}.',
      statusCancelScheduled: 'Renovação cancelada. O plano vale até {{date}}.',
      statusPastDue:
        'Não conseguimos cobrar seu cartão. Atualize a forma de pagamento para manter o selo.',
      statusCanceled: 'Assinatura encerrada.',
      statusIncomplete: 'Pagamento da assinatura pendente.',
      manageCard: 'Gerenciar cartão e faturas',
      cancelRenewal: 'Cancelar renovação',
      resumeRenewal: 'Retomar renovação',
      confirmCancel: 'Cancelar a renovação automática? O plano continua ativo até {{date}}.',
      loadFailed: 'Não foi possível carregar a assinatura.',
      retry: 'Tentar de novo',
      changePeriod: 'Trocar período',
      changeTitle: 'Novo período a partir da próxima renovação',
      changeHint:
        'O período atual segue até {{date}}. Os benefícios são os mesmos; muda só o ciclo e o valor da cobrança.',
      changeConfirm: 'Trocar na próxima renovação ({{date}})',
      changeBack: 'Voltar',
      currentPeriod: 'Atual',
      pendingChange: 'A partir de {{date}}, o plano passa para {{plan}} ({{amount}}).',
      keepCurrent: 'Manter o período atual',
    },
  },
  seo: {
    routes: {
      explore: {
        title: 'Use Guide: passeios, eventos, hospedagem e restaurantes',
        description:
          'Reserve passeios, compre ingressos e encontre onde ficar e onde comer, com avaliações verificadas. Comece por Jericoacoara, Preá e Barrinha.',
      },
      experiences: {
        title: 'Passeios, eventos e atrações | Use Guide',
        description:
          'Passeios, eventos e atrações em Jericoacoara, Preá e Barrinha, com preços, avaliações verificadas e reserva pelo app.',
      },
      services: {
        title: 'Hospedagem, restaurantes, translados e aluguéis | Use Guide',
        description:
          'Hospedagem, restaurantes, translados e aluguéis em Jericoacoara, Preá e Barrinha, com avaliações verificadas.',
      },
      events: {
        title: 'Eventos e ingressos | Use Guide',
        description:
          'Fique por dentro das festas, sunsets, campeonatos de kitesurf e eventos culturais em Jericoacoara e região.',
      },
      tours: {
        title: 'Passeios com reserva pelo app | Use Guide',
        description:
          'Passeios de buggy, quadriciclo, lagoas cristalinas e roteiros imperdíveis no litoral leste e oeste de Jericoacoara.',
      },
      transfers: {
        title: 'Translados: veículos, capacidade e reserva | Use Guide',
        description:
          'Transfers entre Fortaleza, Jijoca, Jericoacoara, Preá e Barrinha: veículos, capacidade e reserva.',
      },
      rentals: {
        title: 'Aluguel de quadriciclos, buggies e bicicletas | Use Guide',
        description:
          'Aluguel de quadriciclos, buggies, bicicletas e equipamentos em Jericoacoara e região.',
      },
      stays: {
        title: 'Hotéis e pousadas | Use Guide',
        description:
          'Seleção curada das melhores pousadas, hotéis boutique e resorts à beira-mar em Jeri, Preá e Barrinha.',
      },
      restaurants: {
        title: 'Restaurantes e bares | Use Guide',
        description:
          'Descubra os melhores restaurantes, bares de praia, frutos do mar frescos e alta gastronomia de Jeri e Preá.',
      },
      attractions: {
        title: 'Atrações e pontos turísticos | Use Guide',
        description:
          'Pedra Furada, Duna do Pôr do Sol, Lagoas e os cartões-postais mais famosos do Parque Nacional de Jericoacoara.',
      },
      guide: {
        title: 'Dicas de viagem | Use Guide',
        description:
          'Tudo o que você precisa saber: taxa de turismo, como chegar, melhor época, traslados e dicas essenciais.',
      },
    },
    destination: {
      title: '{{name}}: o que fazer, onde ficar e onde comer | Use Guide',
      description:
        'Passeios, eventos, hospedagem, restaurantes, translados e aluguéis em {{name}}, com avaliações verificadas e reserva pelo app.',
    },
    destinations: {
      title: 'Escolha seu destino | Use Guide',
      description:
        'Escolha o destino e veja passeios, eventos, hospedagem, restaurantes, translados e aluguéis do lugar, com avaliações verificadas e reserva pelo app.',
    },
    item: {
      title: '{{name}} | Use Guide',
      description: 'Confira informações completas sobre {{name}} no Use Guide.',
    },
    admin: {
      title: 'Painel Administrativo',
      description: 'Área de gestão e moderação de conteúdo do Use Guide.',
    },
    partners: {
      title: 'Seja um Parceiro',
      description:
        'Cadastre seu negócio e alcance milhares de turistas em Jericoacoara, Preá e Barrinha.',
    },
  },
  pages: {
    notFoundTitle: 'Página não encontrada',
    notFoundDescription: 'O endereço que você abriu não existe ou foi alterado.',
    itemUnavailable: 'Este item não está mais disponível.',
    backHome: 'Voltar ao início',
    checkoutResultMissing: 'Não encontramos o pedido deste pagamento.',
    planPaymentTitle: 'Pagamento do plano em processamento',
    planPaymentDescription:
      'Assim que o pagamento for confirmado, o selo aparece na sua área de parceiro.',
    debtPaymentTitle: 'Pagamento da dívida em processamento',
    debtPaymentDescription:
      'Assim que o pagamento for confirmado, a dívida aparece como paga em Recebimentos e as vendas voltam.',
    openPartnerArea: 'Abrir área do parceiro',
    partnerAreaTitle: 'Área do parceiro',
    partnerLoginRequired: 'Entre na sua conta de parceiro para abrir o painel.',
    signIn: 'Entrar',
    partnerOnly: 'Este painel é exclusivo para parceiros cadastrados.',
    adminAreaTitle: 'Acesso restrito',
    adminOnly: 'Este painel é exclusivo para a administração do Use Guide.',
    partnerProfileNotFound: 'Não encontramos o seu cadastro de parceiro.',
    partnerProfileLoadError: 'Não foi possível carregar o seu cadastro de parceiro.',
    crashTitle: 'Algo deu errado',
    crashDescription: 'Esta tela parou de funcionar. Recarregue o app para continuar.',
    crashReload: 'Recarregar',
    partnerSuspendedTitle: 'Conta de parceiro suspensa',
    partnerSuspended:
      'Seu acesso ao painel foi suspenso pela equipe do Use Guide. Fale com o suporte para saber como reativar.',
  },
  localeSuggestion: {
    label: 'Sugestão de idioma',
    message: 'Esta página também está disponível em português.',
    switch: 'Ver em português',
    keep: 'Continuar em português',
  },
  settings: {
    title: 'Configurações',
    back: 'Voltar',
    appearance: 'Aparência',
    language: 'Idioma do Guide',
    support: 'Suporte',
    about: 'Sobre o app',
    theme: { light: 'Claro', dark: 'Escuro', system: 'Sistema' },
    themeDescription: {
      light: 'Tema com tonalidade clara',
      dark: 'Tema escuro, o padrão do app',
      system: 'Acompanha a preferência do dispositivo',
    },
  },
  favorites: {
    title: 'Meus favoritos',
    add: 'Salvar nos favoritos',
    remove: 'Tirar dos favoritos',
    saved: 'Salvo',
    loginPrompt: 'Entre na sua conta para salvar nos favoritos.',
    loginAction: 'Entrar',
    emptyTitle: 'Nenhum favorito salvo',
    emptyDescription: 'Toque no coração de um anúncio para guardar aqui o que você gostou.',
    removeItem: 'Tirar {{name}} dos favoritos',
  },
};

/** pt-BR vai no arquivo inicial; en e fr são baixados só para quem usa (AGENTS.md §12.2, DESIGN.md P11). */
export { ptBR };
