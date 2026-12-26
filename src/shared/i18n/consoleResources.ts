/**
 * Textos do console da equipe (D44, fase 0b). O console tem bundle e i18n próprios (`consoleI18n.ts`) e
 * não carrega os textos do app. pt-BR é a fonte; o termo, a LGPD e a parte comum do treinamento seguem a
 * versão em `STAFF_ONBOARDING_VERSIONS` do servidor: texto novo sobe a versão.
 */

import { type ConsoleCaseworkTranslation, consoleCaseworkPtBR } from './consoleCasework';
import {
  type ConsolePaymentMonitorTranslation,
  consolePaymentMonitorPtBR,
} from './consolePaymentMonitor';
import { type PlaceTimeTranslation, placeTimePtBR } from './placeTimeResources';

export const CONSOLE_ROLE_IDS = [
  'support1',
  'moderation',
  'catalogEditor',
  'support2',
  'trustAnalyst',
  'financeAnalyst',
  'partnerships',
  'supportLead',
  'trustLead',
  'financeApprover',
  'partnershipsLead',
  'catalogLead',
  'communicationsLead',
  'accessAdmin',
  'privacy',
  'legal',
  'auditor',
  'data',
  'opsEngineer',
  'quality',
  'planning',
  'communications',
] as const;
export type ConsoleRoleId = (typeof CONSOLE_ROLE_IDS)[number];

export const CONSOLE_PERMISSIONS = [
  'case.read',
  'case.claim',
  'case.reply',
  'case.requestInfo',
  'case.decide',
  'case.forward',
  'case.assign',
  'case.approve',
  'case.reopen',
  'case.recordContact',
  'record.read',
  'record.readWithoutCase',
  'record.reveal',
  'record.readAccessLog',
  'refund.decide',
  'ticket.returnManually',
  'refund.retry',
  'debt.forgive',
  'penalty.waive',
  'dispute.evidence',
  'payout.read',
  'reconciliation.read',
  'revenue.read',
  'money.approve',
  'verification.decide',
  'listingClaim.decide',
  'report.decide',
  'watchlist.manage',
  'partner.suspend.propose',
  'partner.suspend.approve',
  'buyer.block',
  'buyer.unblock',
  'session.revoke',
  'catalog.edit',
  'catalog.publish',
  'featured.manage',
  'destination.manage',
  'catalogBulk.approve',
  'partner.read',
  'partner.notify',
  'plan.read',
  'plan.price.propose',
  'forceMajeure.decide',
  'notice.write',
  'notice.approveBroad',
  'macro.write',
  'macro.approve',
  'procedure.write',
  'procedure.approve',
  'quality.review',
  'quality.readTeam',
  'schedule.manage',
  'routing.propose',
  'reports.read',
  'reports.export',
  'reports.exportPersonal.approve',
  'ops.read',
  'ops.reprocess',
  'ops.runJob',
  'incident.manage',
  'config.read',
  'config.propose',
  'config.approve',
  'staff.read',
  'staff.invite',
  'staff.offboard',
  'grant.request',
  'grant.approve',
  'group.manage',
  'accessReview.run',
  'breakGlass.request',
  'breakGlass.confirm',
  'org.manage',
  'audit.read.own',
  'audit.read.area',
  'audit.read.all',
  'audit.export',
  'privacy.subject.handle',
  'privacy.authority.handle',
  'privacy.incident.manage',
] as const;
export type ConsolePermission = (typeof CONSOLE_PERMISSIONS)[number];

export const CONSOLE_AUDIT_AREAS = [
  'access',
  'support',
  'trust',
  'finance',
  'partners',
  'catalog',
  'communication',
  'privacy',
  'ops',
  'config',
] as const;
export type ConsoleAuditArea = (typeof CONSOLE_AUDIT_AREAS)[number];

/** Parte de um texto lido em partes (termo, LGPD): parágrafo e, se houver, lista. */
export interface ConsoleReadingPart {
  title: string;
  body: string;
  items?: string[];
}

type Layers = Record<'1' | '2' | '3' | '4', string>;

export interface ConsoleTranslation {
  common: {
    close: string;
    confirm: string;
    cancel: string;
    retry: string;
    offline: string;
    loading: string;
    continue: string;
    save: string;
    done: string;
    more: string;
    reason: string;
    note: string;
    notePlaceholder: string;
    showPassword: string;
    hidePassword: string;
    none: string;
    unknownPerson: string;
    brasilia: string;
    listSeparator: string;
    notificationsArea: string;
  };
  settings: { back: string };
  time: {
    todayAt: string;
    yesterdayAt: string;
    yesterday: string;
    tomorrow: string;
    tomorrowAt: string;
    inMinutes: string;
    inHours: string;
    inDays_one: string;
    inDays_other: string;
    minutes: string;
    hours: string;
    days_one: string;
    days_other: string;
  };
  brand: { name: string; product: string; team: string; myAccount: string; tools: string };
  unavailable: { title: string; body: string };
  crash: { title: string; body: string; reload: string };
  validation: {
    required: string;
    email: string;
    password: string;
    code: string;
    name: string;
    groupName: string;
    noteMax: string;
    endsOn: string;
  };
  leave: { title: string; body: string; bodyNoPassword: string; confirm: string };
  tools: Record<
    'inicio' | 'casos' | 'busca' | 'financeiro' | 'sistema' | 'equipe' | 'auditoria',
    { name: string; description: string }
  >;
  /** Peça compartilhada com o app (`PurchaseNumber`): as mesmas chaves. */
  purchases: { number: { copy: string; copied: string; copyFailed: string } };
  casework: ConsoleCaseworkTranslation;
  paymentMonitor: ConsolePaymentMonitorTranslation;
  placeTime: PlaceTimeTranslation;
  signIn: { email: string; password: string; submit: string; forgot: string; note: string };
  forgot: {
    title: string;
    heading: string;
    intro: string;
    note: string;
    submit: string;
    sent: string;
  };
  code: {
    heading: string;
    intro: string;
    smsHeading: string;
    smsIntro: string;
    label: string;
    digit: string;
    submit: string;
    lost: string;
  };
  lost: {
    heading: string;
    intro: string;
    offboard: { title: string; body: string };
    invite: { title: string; body: string };
    history: { title: string; body: string };
    ok: string;
  };
  invite: {
    heading: string;
    subtitle: string;
    nameLabel: string;
    nameHint: string;
    note: string;
    missingToken: string;
  };
  firstAccess: { title: string; step: string };
  password: {
    heading: string;
    forEmail: string;
    label: string;
    ruleLength: string;
    ruleEmail: string;
    submit: string;
  };
  email: {
    heading: string;
    intro: string;
    note: string;
    confirmed: string;
    resend: string;
    resendIn: string;
    notYet: string;
    sent: string;
  };
  /** Página de ação dos links de e-mail da equipe (CA1 a CA3b, fase 0c). */
  action: {
    confirmed: { heading: string; body: string };
    newPassword: { heading: string; forEmail: string; label: string; submit: string };
    saved: { heading: string; body: string; note: string };
    passwordInvalid: { heading: string; body: string; submit: string };
    emailInvalid: { heading: string; body: string; submit: string };
    offline: string;
  };
  authenticator: {
    heading: string;
    intro: string;
    openApp: string;
    qrLabel: string;
    showQr: string;
    hideQr: string;
    keyLabel: string;
    copy: string;
    copyKey: string;
    copied: string;
    copyFailed: string;
    keyType: string;
    codeLabel: string;
    codePlaceholder: string;
    submit: string;
    smsHeading: string;
    smsIntro: string;
    phoneLabel: string;
    phoneHint: string;
    send: string;
    smsSent: string;
    signInAgain: string;
  };
  reauth: { heading: string; intro: string; submit: string };
  before: {
    title: string;
    roleLine: string;
    roleOnly: string;
    noRole: string;
    confidentiality: string;
    confidentialityDone: string;
    lgpd: string;
    lgpdDone: string;
    accounts: string;
    accountsHint: string;
    accountsDone: string;
    training: string;
    trainingHint: string;
    trainingDone: string;
    missing: string;
    note: string;
  };
  terms: {
    title: string;
    version: string;
    parts: ConsoleReadingPart[];
    accept: string;
    submit: string;
  };
  lgpd: {
    title: string;
    meta: string;
    partTitle: string;
    progress: string;
    parts: ConsoleReadingPart[];
    back: string;
    /** Nome do botão para leitor de tela: começa pela palavra visível e não se confunde com o `<`. */
    backLabel: string;
    next: string;
    finish: string;
  };
  accounts: {
    title: string;
    intro: string;
    label: string;
    add: string;
    remove: string;
    none: string;
    limit: string;
    invalid: string;
    repeated: string;
    save: string;
    saved: string;
  };
  training: {
    title: string;
    does: string;
    forwards: string;
    forwardsNone: string;
    how: string;
    howDirect: string;
    howApproval: string;
    common: string;
    commonItems: string[];
    finish: string;
  };
  noAccess: { title: string; body: string; who: string; whoLine: string };
  account: {
    title: string;
    roles: string;
    rolesNone: string;
    roleUntil: string;
    trainings: string;
    trainingsUntil: string;
    trainingsMissing: string;
    accounts: string;
    accountsCount_one: string;
    accountsCount_other: string;
    accountsNone: string;
    sessions: string;
    sessionsSub: string;
    sessionsTitle: string;
    sessionsBody: string;
    sessionsConfirm: string;
    preferences: string;
    preferencesLine: string;
    language: string;
    theme: string;
    themes: Record<'dark' | 'light' | 'system', string>;
    locales: Record<'pt-BR' | 'en' | 'fr', string>;
    signOut: string;
    termsRow: string;
    lgpdRow: string;
    trainingRow: string;
    versionOn: string;
    until: string;
  };
  /** Faixa da versão nova do console (D47). */
  versionBar: {
    title: string;
    body: string;
    update: string;
  };
  home: {
    forYou: string;
    grantsToApprove: string;
    grantLine: string;
    grantsMore: string;
    invitesOpen: string;
    invitesLine: string;
    onboarding: string;
    onboardingOne: string;
    onboardingMany_one: string;
    onboardingMany_other: string;
    missing: Record<'confidentiality' | 'lgpd' | 'accounts' | 'training', string>;
    team: string;
    people: string;
    peopleActive_one: string;
    peopleActive_other: string;
    groups: string;
    emptyTitle: string;
    emptyBody: string;
    access: string;
    accessRole: string;
    accessRoleUntil: string;
    trainingsLine: string;
    review: string;
    reviewLine_one: string;
    reviewLine_other: string;
    noOwnerOne: string;
    noOwnerMany_one: string;
    noOwnerMany_other: string;
    noOwnerLine: string;
  };
  team: {
    people: string;
    groups: string;
    roles: string;
    rolesLine: string;
    grants: string;
    grantsForYou_one: string;
    grantsForYou_other: string;
    grantsNone: string;
    invites: string;
    invitesOpen_one: string;
    invitesOpen_other: string;
    invitesNone: string;
    statsPeopleLine_one: string;
    statsPeopleLine_other: string;
    review: string;
    reviewOpen_one: string;
    reviewOpen_other: string;
    reviewDone: string;
    reviewNext: string;
    groupsNoOwner_one: string;
    groupsNoOwner_other: string;
  };
  people: {
    title: string;
    active: string;
    onboarding: string;
    offboarded: string;
    since: string;
    pendingRole: string;
    invite: string;
    empty: string;
  };
  peopleTable: Record<
    | 'person'
    | 'status'
    | 'since'
    | 'end'
    | 'review'
    | 'reviewPending'
    | 'reviewKept'
    | 'terms'
    | 'version'
    | 'lgpd'
    | 'training'
    | 'done'
    | 'missing',
    string
  >;
  person: {
    title: string;
    status: string;
    invitedBy: string;
    terms: string;
    termsValue: string;
    lgpd: string;
    lgpdValue: string;
    declared: string;
    roles: string;
    roleLine: string;
    roleLineTemporary: string;
    end: string;
    endLabel: string;
    pendingLine: string;
    pending: string;
    propose: string;
    offboard: string;
    missing: string;
    noRoles: string;
    ownedGroups: string;
  };
  scope: { allLocales: string; allDestinations: string };
  statuses: Record<'onboarding' | 'active' | 'offboarded', string>;
  offboard: { heading: string; body: string; submit: string; done: string };
  endRole: { heading: string; body: string; submit: string; done: string };
  /** Quem passa a cuidar dos grupos de quem sai ou perde o papel (EQ3b, EQ3c, EQ11b; D46). */
  handover: {
    title: string;
    offboardBody: string;
    roleBody: string;
    groupLine_zero: string;
    groupLine_one: string;
    groupLine_other: string;
    isNew: string;
    label: string;
    labelFor: string;
    placeholder: string;
    candidate: string;
    you: string;
    missing: string;
    addedOffboard_one: string;
    addedOffboard_other: string;
    addedRevoke_one: string;
    addedRevoke_other: string;
    changedOffboard: string;
    changedRevoke: string;
  };
  propose: {
    title: string;
    group: string;
    groupLine: string;
    noGroups: string;
    submit: string;
    sentPending: string;
    sentActive: string;
  };
  groups: {
    title: string;
    people_zero: string;
    people_one: string;
    people_other: string;
    noOwner: string;
    waiting: string;
    owner: string;
    create: string;
    empty: string;
  };
  group: {
    title: string;
    owner: string;
    all: string;
    roleSection: string;
    role: string;
    locales: string;
    destinations: string;
    review: string;
    reviewValue: string;
    people: string;
    personSince: string;
    personTemporary: string;
    personOnboarding: string;
    invite: string;
    inviteToGroup: string;
    edit: string;
    empty: string;
    chooseOwner: string;
    /** Por que ninguém cuida do grupo (D46 regra 6); `gapRule` diz quem cuida até alguém escolher. */
    gap: Record<
      | 'temporaryEnded'
      | 'notReviewed'
      | 'roleTraining'
      | 'roleEnded'
      | 'firstAccess'
      | 'offboarded'
      | 'other',
      string
    >;
    gapRule: string;
    gapRuleViewer: string;
  };
  groupForm: {
    createTitle: string;
    editTitle: string;
    name: string;
    role: string;
    rolePlaceholder: string;
    locales: string;
    destinations: string;
    allDestinations: string;
    owner: string;
    ownerPlaceholder: string;
    ownerHint: string;
    submitCreate: string;
    submitEdit: string;
    created: string;
    saved: string;
  };
  destinations: Record<'jericoacoara' | 'prea' | 'barrinha-de-baixo', string>;
  roles: { title: string; footer: string; layers: Layers };
  role: {
    layers: Layers;
    can: string;
    forwards: string;
    proposer: string;
    approver: string;
    review: string;
    reviewValue: string;
    requires: string;
  };
  roleNames: Record<ConsoleRoleId, string>;
  ownerRole: string;
  ownerRoleShort: string;
  permissions: Record<ConsolePermission, string>;
  proposers: Record<'groupOwner' | 'accessAdmin' | 'owner', string>;
  approvers: Record<'accessAdmin' | 'owner' | 'accessAdminOrOwner', string>;
  /** Quem concede e quem aprova como valor da ficha do papel (EQ7), sem artigo. */
  roleParties: Record<
    'groupOwner' | 'accessAdmin' | 'owner' | 'accessAdminOrOwner' | 'none',
    string
  >;
  trainingKinds: Record<'role' | 'leader' | 'lgpdAdvanced', string>;
  grants: {
    title: string;
    forYou: string;
    active: string;
    ended: string;
    pendingLine: string;
    expiresIn: string;
    activeLine: string;
    activeLineTemporary: string;
    endedLine: string;
    endedStatus: Record<'rejected' | 'revoked' | 'expired', string>;
    note: string;
    empty: string;
  };
  decide: {
    title: string;
    person: string;
    role: string;
    group: string;
    scope: string;
    access: string;
    accessPermanent: string;
    accessTemporary: string;
    proposedBy: string;
    proposedValue: string;
    reason: string;
    decision: string;
    approve: string;
    reject: string;
    approved: string;
    rejected: string;
    cannotDecide: string;
  };
  selfApprove: { heading: string; body: string; submit: string };
  invites: {
    title: string;
    open: string;
    accepted: string;
    revoked: string;
    expires: string;
    expired: string;
    acceptedOn: string;
    revokedLine: string;
    note: string;
    cancel: string;
    empty: string;
  };
  inviteForm: {
    title: string;
    email: string;
    group: string;
    groupLine: string;
    note: string;
    info: string;
    submit: string;
    noGroups: string;
  };
  inviteCreated: {
    title: string;
    heading: string;
    body: string;
    copy: string;
    copied: string;
    warn: string;
    done: string;
  };
  revokeInvite: { heading: string; body: string; submit: string; done: string };
  /** Acesso sem data de fim ou temporário, no convite e na proposta (EQ10, EQ8; D45). */
  access: {
    label: string;
    permanent: string;
    temporary: string;
    permanentHint: string;
    until: string;
    untilHint: string;
  };
  /** Revisão trimestral de acessos (EQ11, PC; D45). */
  review: {
    title: string;
    period: string;
    progress_one: string;
    progress_other: string;
    progressDone: string;
    rule: string;
    groupLabel: string;
    left_one: string;
    left_other: string;
    since: string;
    temporary: string;
    trainingDone: string;
    trainingMissing: string;
    ownedGroups_one: string;
    ownedGroups_other: string;
    kept: string;
    keptAnnounce: string;
    keep: string;
    keepLabel: string;
    remove: string;
    removeLabel: string;
    closedTitle: string;
    closedBody: string;
    emptyTitle: string;
    emptyBody: string;
    doneStat: string;
    doneValue: string;
    whenToday: string;
    onDate: string;
    table: Record<
      | 'person'
      | 'group'
      | 'role'
      | 'since'
      | 'end'
      | 'training'
      | 'review'
      | 'trainingOk'
      | 'trainingMissing',
      string
    >;
  };
  /** Tirar na revisão (EQ11b): os motivos de "Encerrar papel", em página (DESIGN.md §8). */
  reviewRemove: { heading: string; body: string; submit: string; done: string };
  audit: {
    scopeLabel: string;
    own: string;
    area: string;
    all: string;
    areaLabel: string;
    allAreas: string;
    empty: string;
  };
  auditEntry: {
    title: string;
    who: string;
    what: string;
    target: string;
    reason: string;
    note: string;
    when: string;
    from: string;
    session: string;
    requestId: string;
    keptUntil: string;
    marks: string;
    flags: Record<
      'noSecondPerson' | 'stepUp' | 'onOffboard' | 'onRoleEnd' | 'onReviewRemove',
      string
    >;
  };
  auditTable: Record<'when' | 'who' | 'role' | 'what' | 'target' | 'reason' | 'from', string>;
  auditActions: Record<string, string>;
  auditGrantActions: Record<
    'propose' | 'approve' | 'reject' | 'activate' | 'revoke' | 'keep' | 'lapse',
    string
  >;
  /** Quem agiu quando a ação é do próprio sistema (fim de acesso não revisado). */
  auditSystem: { name: string; role: string };
  auditTargets: {
    forPerson: string;
    group: string;
    version: string;
    personRole: string;
    withId: string;
    groupOwner: string;
  };
  auditTargetTypes: Record<
    'staffMember' | 'staffGrant' | 'staffGroup' | 'staffInvite' | 'case' | 'purchase' | 'search',
    string
  >;
  /** Por qual dado a pessoa foi buscada; o que foi digitado não fica no registro. */
  auditSearch: Record<'username' | 'email' | 'phone' | 'name', string>;
  auditAreas: Record<ConsoleAuditArea, string>;
  reasons: {
    proposal: Record<'newMember' | 'roleChange' | 'coverage' | 'project' | 'other', string>;
    rejection: Record<
      'notNeeded' | 'insufficientJustification' | 'separationOfDuties' | 'other',
      string
    >;
    approval: Record<'justified' | 'other', string>;
    revocation: Record<
      'roleChange' | 'leftGroup' | 'noLongerNeeded' | 'security' | 'policyViolation' | 'other',
      string
    >;
    offboarding: Record<
      'leftCompany' | 'contractEnded' | 'security' | 'policyViolation' | 'other',
      string
    >;
    inviteRevocation: Record<'wrongEmail' | 'notNeeded' | 'security' | 'other', string>;
    review: Record<'stillNeeded' | 'notReviewed', string>;
    recordBlocked: Record<'conflict', string>;
  };
  errors: Record<string, string>;
}

export const consolePtBR: ConsoleTranslation = {
  common: {
    close: 'Fechar',
    confirm: 'Confirmar',
    cancel: 'Cancelar',
    retry: 'Tentar de novo',
    offline: 'Sem internet',
    loading: 'Carregando…',
    continue: 'Continuar',
    save: 'Salvar',
    done: 'Pronto',
    more: 'Ver mais',
    reason: 'Motivo',
    note: 'Nota',
    notePlaceholder: 'Nota (opcional, só na Auditoria)',
    showPassword: 'Mostrar a senha',
    hidePassword: 'Esconder a senha',
    none: '—',
    unknownPerson: 'pessoa que saiu da equipe',
    brasilia: '(Brasília)',
    listSeparator: ' · ',
    notificationsArea: 'Avisos',
  },
  validation: {
    required: 'Preencha este campo.',
    email: 'Digite um e-mail válido.',
    password: 'A senha precisa de pelo menos 12 caracteres e ser diferente do e-mail.',
    code: 'Digite os 6 números.',
    name: 'Só letras, como "Lia S.", até 40 caracteres.',
    groupName: 'De 2 a 60 caracteres.',
    noteMax: 'Até 500 caracteres.',
    endsOn: 'Escolha um dia de amanhã até 180 dias.',
  },
  leave: {
    title: 'Sair do console?',
    body: 'Para continuar, entre de novo com o e-mail e a senha.',
    bodyNoPassword: 'Você ainda não criou a senha: para voltar, vai precisar de um convite novo.',
    confirm: 'Sair',
  },
  settings: { back: 'Voltar' },
  time: {
    todayAt: 'hoje, {{time}}',
    yesterdayAt: 'ontem, {{time}}',
    yesterday: 'ontem',
    tomorrow: 'amanhã',
    tomorrowAt: 'amanhã, {{time}}',
    inMinutes: 'em {{count}} min',
    inHours: 'em {{count}} h',
    inDays_one: 'em {{count}} dia',
    inDays_other: 'em {{count}} dias',
    minutes: '{{count}} min',
    hours: '{{count}} h',
    days_one: '{{count}} dia',
    days_other: '{{count}} dias',
  },
  brand: {
    name: 'Console',
    product: 'Use Guide',
    team: 'Console da equipe',
    myAccount: 'Minha conta',
    tools: 'Ferramentas',
  },
  unavailable: {
    title: 'Console indisponível',
    body: 'O console da equipe não está configurado neste endereço. Fale com o Responsável do produto.',
  },
  crash: {
    title: 'Algo deu errado',
    body: 'O console encontrou um problema inesperado. Recarregue a página.',
    reload: 'Recarregar',
  },
  tools: {
    inicio: { name: 'Início', description: 'O que é seu agora' },
    casos: { name: 'Casos', description: 'Pedidos de ajuda e filas' },
    busca: { name: 'Busca', description: 'Compras e pessoas' },
    financeiro: { name: 'Financeiro', description: 'Conferência com o Stripe e compras por etapa' },
    sistema: { name: 'Sistema', description: 'Avisos do Stripe ao app' },
    equipe: { name: 'Equipe', description: 'Pessoas, grupos, papéis e acesso' },
    auditoria: { name: 'Auditoria', description: 'Tudo que a equipe faz e lê' },
  },
  purchases: {
    number: {
      copy: 'Copiar número {{number}}',
      copied: 'Número copiado',
      copyFailed: 'Não foi possível copiar',
    },
  },
  casework: consoleCaseworkPtBR,
  paymentMonitor: consolePaymentMonitorPtBR,
  placeTime: placeTimePtBR,
  signIn: {
    email: 'E-mail de trabalho',
    password: 'Senha',
    submit: 'Entrar',
    forgot: 'Esqueci a senha',
    note: 'Contas de comprador e de parceiro não entram aqui. A conta da equipe é outra, criada pelo convite.',
  },
  forgot: {
    title: 'Esqueci a senha',
    heading: 'Criar uma senha nova',
    intro: 'Digite o e-mail de trabalho. O link para criar a senha nova vale 1 hora.',
    note: 'Se o e-mail for de uma conta da equipe, o link chega em alguns minutos. A segunda etapa não muda: depois da senha nova, o console pede o código do app autenticador.',
    submit: 'Enviar link',
    sent: 'Pronto. Se o e-mail for de uma conta da equipe, o link chega em alguns minutos.',
  },
  code: {
    heading: 'Código do app autenticador',
    intro: 'Abra o app autenticador e digite o código de 6 números.',
    smsHeading: 'Código por SMS',
    smsIntro:
      'No emulador local, a segunda etapa é por SMS. O código aparece no terminal do emulador.',
    label: 'Código de 6 números',
    digit: 'Número {{n}} de 6',
    submit: 'Entrar',
    lost: 'Perdi o acesso ao app',
  },
  lost: {
    heading: 'Perdeu o app autenticador?',
    intro:
      'Ninguém da equipe troca a segunda etapa de outra pessoa. Peça um convite novo a quem cuida do seu grupo.',
    offboard: { title: 'Esta conta é desligada', body: 'seus papéis saem na hora' },
    invite: { title: 'Você entra pelo convite novo', body: 'mesmo e-mail, senha e app novos' },
    history: { title: 'O histórico fica na Auditoria', body: 'nada é apagado' },
    ok: 'Entendi',
  },
  invite: {
    heading: 'Entrar na equipe',
    subtitle: 'Console da equipe do Use Guide',
    nameLabel: 'Seu nome na equipe',
    nameHint:
      'Primeiro nome e a inicial do sobrenome. É assim que a equipe e a Auditoria mostram você.',
    note: 'Este link vale uma vez, até 72 h depois de criado. A conta da equipe nasce dele; contas de comprador e de parceiro não servem aqui.',
    missingToken: 'Este link está incompleto. Abra de novo o link inteiro que você recebeu.',
  },
  firstAccess: { title: 'Primeiro acesso', step: 'Passo {{n}} de {{total}}' },
  password: {
    heading: 'Crie sua senha',
    forEmail: 'Para <email/>',
    label: 'Senha',
    ruleLength: 'Pelo menos 12 caracteres',
    ruleEmail: 'Diferente do e-mail',
    submit: 'Criar senha',
  },
  email: {
    heading: 'Confirme seu e-mail',
    intro: 'Enviamos um link para <email/>. Abra o link e volte aqui.',
    note: 'A segunda etapa só pode ser ativada com o e-mail confirmado. Isso prova que o e-mail é seu, além do link do convite.',
    confirmed: 'Já confirmei',
    resend: 'Reenviar link',
    resendIn: 'Reenviar link · em {{count}} s',
    notYet: 'O e-mail ainda não foi confirmado. Abra o link que enviamos e tente de novo.',
    sent: 'Link enviado.',
  },
  action: {
    confirmed: {
      heading: 'E-mail confirmado',
      body: 'Agora dá para ativar o app autenticador. Se o primeiro acesso estiver aberto em outro aparelho, toque em <b>{{button}}</b> nele, ou continue por aqui.',
    },
    newPassword: {
      heading: 'Crie uma senha nova',
      forEmail: 'Para <email/>',
      label: 'Senha nova',
      submit: 'Salvar senha',
    },
    saved: {
      heading: 'Senha nova salva',
      body: 'Entre com o e-mail de trabalho e a senha nova. Depois vem o código do app autenticador, ou, no primeiro acesso, a configuração dele.',
      note: 'Por segurança, a conta saiu dos outros aparelhos em que estava aberta.',
    },
    passwordInvalid: {
      heading: 'Este link não vale mais',
      body: 'Ele já foi usado ou passou de 1 hora. Peça outro na tela de entrada.',
      submit: 'Pedir outro link',
    },
    emailInvalid: {
      heading: 'Este link não vale mais',
      body: 'Ele já foi usado ou venceu. Se o e-mail ainda não estiver confirmado, peça outro link na tela do primeiro acesso.',
      submit: 'Abrir o console',
    },
    offline: 'O link continua valendo. Confira a conexão e tente de novo.',
  },
  authenticator: {
    heading: 'Configure o app autenticador',
    intro: 'Use Google Authenticator, Microsoft Authenticator ou 1Password.',
    openApp: 'Abrir no app autenticador',
    qrLabel: 'Código QR para o app autenticador',
    showQr: 'Mostrar QR Code para outro aparelho',
    hideQr: 'Esconder QR Code',
    keyLabel: 'Ou digite a chave no app',
    copy: 'Copiar',
    copyKey: 'Copiar a chave',
    copied: 'Chave copiada',
    copyFailed: 'Não deu para copiar. Toque na chave para selecionar e copie.',
    keyType: 'Se o app perguntar o tipo de chave, escolha <b>Baseada no horário</b>.',
    codeLabel: 'Código que o app mostra',
    codePlaceholder: 'Código de 6 números',
    submit: 'Ativar',
    smsHeading: 'Cadastre o celular',
    smsIntro:
      'No emulador local, a segunda etapa é por SMS. O código aparece no terminal do emulador.',
    phoneLabel: 'Celular',
    phoneHint: 'Com o código do país, como +55 88 99999 9999.',
    send: 'Enviar código',
    smsSent: 'Código enviado. Digite os 6 números.',
    signInAgain: 'App ativado. Entre de novo com a senha e o código para continuar.',
  },
  reauth: {
    heading: 'Confirme que é você',
    intro: 'Digite a sua senha. Depois, o console pede o código do app autenticador.',
    submit: 'Continuar',
  },
  before: {
    title: 'Antes de começar',
    roleLine: 'Seu papel: <b>{{role}}</b> · Grupo {{group}}',
    roleOnly: 'Seu papel: <b>{{role}}</b>',
    noRole: 'Seu papel aparece aqui quando for concedido.',
    confidentiality: 'Termo de confidencialidade',
    confidentialityDone: 'Aceito {{when}}',
    lgpd: 'LGPD para a equipe',
    lgpdDone: 'Concluído {{when}} · vale 12 meses',
    accounts: 'Suas contas no Use Guide',
    accountsHint: 'Para o console não entregar o que é seu',
    accountsDone: 'Informadas {{when}}',
    training: 'Treinamento: {{role}}',
    trainingHint: 'Libera o papel · vale 12 meses',
    trainingDone: 'Concluído {{when}}',
    missing: 'falta',
    note: 'O console abre quando o termo, a LGPD e as contas estiverem feitos. Cada papel começa a valer depois do treinamento dele.',
  },
  terms: {
    title: 'Termo de confidencialidade',
    version: 'Versão {{version}} · 8 de dezembro de 2026',
    parts: [
      {
        title: '1. O que este termo cobre',
        body: 'Tudo o que você vê ou faz no console da equipe do Use Guide: dados de compradores, parceiros, estabelecimentos, pedidos, reservas, pagamentos e da própria equipe, e as regras internas da operação.',
      },
      {
        title: '2. Para que você usa',
        body: 'Só para a tarefa do seu papel, no caso em que está trabalhando. Abrir uma ficha sem motivo é proibido, mesmo quando o console deixa.',
      },
      {
        title: '3. O que não pode',
        body: '',
        items: [
          'Copiar, fotografar, gravar a tela, exportar ou guardar fora do console o que viu nele.',
          'Contar ou mostrar a quem não é da equipe, ou a quem é da equipe e não precisa saber.',
          'Usar o que viu para benefício seu ou de outra pessoa.',
          'Atender caso ou abrir ficha ligados às suas contas, aos seus negócios ou aos de pessoas próximas. Declare suas contas no primeiro acesso e mantenha a lista em dia.',
        ],
      },
      {
        title: '4. Seu acesso é só seu',
        body: 'Conta, senha e app autenticador são pessoais. Não empreste, não divida a sessão e não entre como outra pessoa.',
      },
      {
        title: '5. Tudo fica registrado',
        body: 'Cada ação, decisão e ficha aberta fica na Auditoria com o seu nome, a hora, de onde e o motivo. Ninguém edita a Auditoria.',
      },
      {
        title: '6. Incidente',
        body: 'Se suspeitar de vazamento, perda de aparelho, acesso indevido ou erro com dado pessoal, avise na hora o Responsável do produto. Não tente apagar nada.',
      },
      {
        title: '7. Depois de sair',
        body: 'Estas obrigações continuam valendo depois que você deixar a equipe.',
      },
      {
        title: '8. Descumprimento',
        body: 'Leva à perda do acesso na hora e às medidas do seu contrato e da lei, inclusive da LGPD (Lei 13.709/2018).',
      },
    ],
    accept: 'Li e aceito o termo',
    submit: 'Aceitar',
  },
  lgpd: {
    title: 'LGPD para a equipe',
    meta: 'Versão {{version}} · cerca de 20 minutos',
    partTitle: '{{n}} de {{total}} · {{title}}',
    progress: 'Parte {{n}} de {{total}}',
    parts: [
      {
        title: 'O que é dado pessoal',
        body: 'Dado pessoal é qualquer informação que identifica uma pessoa ou permite identificá-la: nome, e-mail, telefone, @, endereço, foto, IP, um pedido ligado a ela. A LGPD (Lei 13.709/2018) chama de sensível o dado sobre saúde, vida sexual, origem racial ou étnica, religião, opinião política, filiação a sindicato, e o dado genético ou biométrico. No Use Guide, CPF, CNPJ de pessoa física e documentos são dados restritos: ficam cifrados e nunca aparecem por inteiro.',
      },
      {
        title: 'Por que o Use Guide trata dados',
        body: 'Cada dado tem um motivo previsto em lei (art. 7º): cumprir o contrato com quem compra e com quem vende, cumprir obrigação legal (fiscal, por exemplo), proteger contra fraude e garantir a segurança (legítimo interesse) e defender direitos num processo. Os princípios valem para você em toda tarefa (art. 6º): use o dado só para a finalidade do caso e só o necessário.',
      },
      {
        title: 'Dado pessoal no console',
        body: 'O console mostra o mínimo. E-mail e telefone aparecem mascarados; só o papel Privacidade revela um campo, com motivo, por 5 minutos. Dado restrito, como CPF, nunca aparece. Abrir uma ficha fica registrado, mesmo sem nenhuma ação; sem caso ligado, o console pede o motivo.',
      },
      {
        title: 'O que nunca fazer',
        body: '',
        items: [
          'Copiar dado para planilha, chat, e-mail pessoal ou print.',
          'Conversar com cliente ou parceiro fora da plataforma.',
          'Pedir dado que o procedimento não pede, como CPF ou foto de documento.',
          'Escrever dado pessoal na nota de uma decisão: a nota fica na Auditoria por 5 anos.',
        ],
      },
      {
        title: 'Direitos e incidentes',
        body: 'A pessoa pode pedir acesso, correção, exclusão e portabilidade dos próprios dados (art. 18). Não responda por conta própria: encaminhe ao papel Privacidade. Incidente com dado pessoal (vazamento, acesso indevido, perda de aparelho) é avisado na hora ao Responsável do produto; a comunicação à ANPD e às pessoas afetadas segue a Resolução CD/ANPD nº 15/2024, em até 3 dias úteis.',
      },
    ],
    back: 'Voltar',
    backLabel: 'Voltar à parte anterior',
    next: 'Próxima',
    finish: 'Concluí',
  },
  accounts: {
    title: 'Suas contas no Use Guide',
    intro:
      'Informe o @ das contas que você usa no app, como comprador ou como parceiro. O console não entrega casos nem abre fichas ligados a elas.',
    label: '@ da conta',
    add: 'Incluir',
    remove: 'Tirar @{{username}}',
    none: 'Não tenho conta no Use Guide',
    limit: 'Até 20 contas.',
    invalid: 'Use o @ como aparece no app: letras, números, ponto ou sublinhado.',
    repeated: 'Este @ já está na lista.',
    save: 'Salvar',
    saved: 'Contas salvas.',
  },
  training: {
    title: 'Treinamento: {{role}}',
    does: 'O que você faz',
    forwards: 'Para quem passa adiante',
    forwardsNone: 'Ninguém: as decisões do papel param em você.',
    how: 'Como o papel chega a você',
    howDirect:
      '{{proposer}} concede; o dono do grupo revisa a cada 3 meses; o treinamento vale 12 meses.',
    howApproval:
      '{{proposer}} propõe e {{approver}} aprova; o dono do grupo revisa a cada 3 meses; o treinamento vale 12 meses.',
    common: 'Igual para todos os papéis',
    commonItems: [
      'Toda decisão pede um motivo da lista; a nota é opcional e fica na Auditoria.',
      'Acima da sua alçada, a decisão vai para outra pessoa aprovar. Ninguém aprova a própria proposta.',
      'O console não entrega caso nem abre ficha ligados às suas contas declaradas.',
      'Em dúvida, passe adiante em vez de decidir.',
    ],
    finish: 'Concluí',
  },
  noAccess: {
    title: 'Esta página não está no seu papel',
    body: 'Pessoas e grupos da equipe são de quem cuida de grupos e do Administrador de acesso. Se precisar, fale com quem cuida do seu grupo.',
    who: 'Quem cuida do seu grupo',
    whoLine: '{{name}} · {{group}}',
  },
  account: {
    title: 'Minha conta',
    roles: 'Meus papéis',
    rolesNone: 'nenhum papel ainda',
    roleUntil: '{{role}} até {{date}}',
    trainings: 'Termo e treinamentos',
    trainingsUntil: 'em dia até {{date}}',
    trainingsMissing: 'falta fazer',
    accounts: 'Minhas contas no Use Guide',
    accountsCount_one: '{{count}} conta',
    accountsCount_other: '{{count}} contas',
    accountsNone: 'nenhuma conta',
    sessions: 'Sair de todos os aparelhos',
    sessionsSub: 'inclusive deste',
    sessionsTitle: 'Sair de todos os aparelhos?',
    sessionsBody:
      'O console fecha em todos os aparelhos onde você entrou, inclusive neste. Para voltar, entre com a senha e o código.',
    sessionsConfirm: 'Sair de todos',
    preferences: 'Idioma e tema',
    preferencesLine: '{{locale}} · {{theme}}',
    language: 'Idioma',
    theme: 'Tema',
    themes: { dark: 'escuro', light: 'claro', system: 'do aparelho' },
    locales: { 'pt-BR': 'Português', en: 'English', fr: 'Français' },
    signOut: 'Sair do console',
    termsRow: 'Termo de confidencialidade',
    lgpdRow: 'LGPD para a equipe',
    trainingRow: 'Treinamento: {{role}}',
    versionOn: 'versão {{version}} · {{date}}',
    until: 'até {{date}}',
  },
  versionBar: {
    title: 'Versão nova do console',
    body: 'Atualize quando terminar o que está fazendo.',
    update: 'Atualizar',
  },
  home: {
    forYou: 'Para você',
    grantsToApprove: 'Concessões para aprovar',
    grantLine: '{{person}} → {{role}}',
    grantsMore: '{{first}} e mais {{count}}',
    invitesOpen: 'Convites abertos',
    invitesLine: '{{count}} · o primeiro vence {{when}}',
    onboarding: 'No primeiro acesso',
    onboardingOne: '{{name}} · faltam {{missing}}',
    onboardingMany_one: '{{count}} pessoa',
    onboardingMany_other: '{{count}} pessoas',
    missing: {
      confidentiality: 'o termo',
      lgpd: 'a LGPD',
      accounts: 'as contas',
      training: 'o treinamento',
    },
    team: 'A equipe',
    people: 'Pessoas',
    peopleActive_one: '{{count}} ativa',
    peopleActive_other: '{{count}} ativas',
    groups: 'Grupos',
    emptyTitle: 'Nada para você agora',
    emptyBody: 'Quando houver algo do seu papel, aparece aqui.',
    access: 'Seu acesso',
    accessRole: 'Grupo {{group}}',
    accessRoleUntil: 'Grupo {{group}} · até {{date}}',
    trainingsLine: 'em dia até {{date}}',
    review: 'Revisão de acessos',
    reviewLine_one: 'falta {{count}} de {{total}} · <warn>termina {{when}}</warn>',
    reviewLine_other: 'faltam {{count}} de {{total}} · <warn>termina {{when}}</warn>',
    noOwnerOne: 'Grupo sem quem cuida',
    noOwnerMany_one: '{{count}} grupo sem quem cuida',
    noOwnerMany_other: '{{count}} grupos sem quem cuida',
    noOwnerLine: '{{groups}} · escolher quem cuida',
  },
  team: {
    people: 'Pessoas',
    groups: 'Grupos',
    roles: 'Papéis',
    rolesLine: '{{count}} em 4 camadas',
    grants: 'Concessões',
    grantsForYou_one: '{{count}} para você',
    grantsForYou_other: '{{count}} para você',
    grantsNone: 'nada para você',
    invites: 'Convites',
    invitesOpen_one: '{{count}} aberto',
    invitesOpen_other: '{{count}} abertos',
    invitesNone: 'nenhum aberto',
    statsPeopleLine_one: '{{count}} ativa · {{onboarding}} no primeiro acesso',
    statsPeopleLine_other: '{{count}} ativas · {{onboarding}} no primeiro acesso',
    review: 'Revisão de acessos',
    reviewOpen_one: '{{month}} · falta {{count}} de {{total}} · termina {{when}}',
    reviewOpen_other: '{{month}} · faltam {{count}} de {{total}} · termina {{when}}',
    reviewDone: '{{month}} · tudo revisado',
    reviewNext: 'abre em 1º de {{month}}',
    groupsNoOwner_one: '{{count}} sem quem cuida',
    groupsNoOwner_other: '{{count}} sem quem cuida',
  },
  people: {
    title: 'Pessoas',
    active: 'Ativas · {{count}}',
    onboarding: 'Primeiro acesso · {{count}}',
    offboarded: 'Desligadas',
    since: 'desde {{date}}',
    pendingRole: '{{role}} aguardando',
    invite: 'Convidar pessoa',
    empty: 'Ninguém nesta lista.',
  },
  peopleTable: {
    person: 'Pessoa',
    status: 'Situação',
    since: 'Desde',
    end: 'Fim',
    review: 'Revisão',
    reviewPending: 'pendente',
    reviewKept: 'mantida {{date}}',
    terms: 'Termo',
    version: 'v{{version}}',
    lgpd: 'LGPD',
    training: 'Treinamento',
    done: 'feito',
    missing: 'falta',
  },
  person: {
    title: 'Pessoa da equipe',
    status: 'Situação',
    invitedBy: 'Convidado por',
    terms: 'Termo',
    termsValue: 'versão {{version}} · {{date}}',
    lgpd: 'LGPD',
    lgpdValue: 'até {{date}}',
    declared: 'Contas declaradas',
    roles: 'Papéis',
    roleLine: 'Grupo {{group}} · desde {{date}}',
    roleLineTemporary: 'Grupo {{group}} · temporário até {{date}}',
    end: 'Encerrar',
    endLabel: 'Encerrar {{role}}',
    pendingLine: 'proposto por {{name}} · aguardando aprovação',
    pending: 'pendente',
    propose: 'Propor papel',
    offboard: 'Desligar',
    missing: 'falta',
    noRoles: 'Nenhum papel.',
    ownedGroups: 'Cuida dos grupos',
  },
  scope: { allLocales: 'todos os idiomas', allDestinations: 'todos os destinos' },
  statuses: { onboarding: 'primeiro acesso', active: 'ativa', offboarded: 'desligada' },
  offboard: {
    heading: 'Desligar {{name}}?',
    body: 'Na hora: sai de todos os aparelhos, perde os papéis e a conta é apagada. Nome e e-mail saem da ficha. O histórico fica na Auditoria.',
    submit: 'Desligar agora',
    done: '{{name}} foi desligada.',
  },
  endRole: {
    heading: 'Encerrar {{role}}?',
    body: '{{name}} perde o papel na hora e sai do grupo {{group}}. Os outros papéis continuam.',
    submit: 'Encerrar papel',
    done: 'Papel encerrado.',
  },
  handover: {
    title: 'Grupos que {{name}} cuida · {{count}}',
    offboardBody: 'Cada grupo precisa de alguém que cuide: escolha antes de desligar.',
    roleBody:
      'Sem este papel, {{name}} não pode mais cuidar de grupos: escolha quem passa a cuidar.',
    groupLine_zero: '{{role}} · nenhuma pessoa',
    groupLine_one: '{{role}} · {{count}} pessoa',
    groupLine_other: '{{role}} · {{count}} pessoas',
    isNew: 'novo',
    label: 'Quem passa a cuidar',
    labelFor: 'Quem passa a cuidar de {{group}}',
    placeholder: 'Escolha quem cuida',
    candidate: '{{name}} · {{role}}',
    you: '{{name}} (você)',
    missing: 'Escolha quem passa a cuidar deste grupo.',
    addedOffboard_one:
      '{{name}} passou a cuidar de mais um grupo enquanto você escolhia: {{groups}}. Escolha quem cuida dele também. Nada foi desligado.',
    addedOffboard_other:
      '{{name}} passou a cuidar de mais {{count}} grupos enquanto você escolhia: {{groups}}. Escolha quem cuida deles também. Nada foi desligado.',
    addedRevoke_one:
      '{{name}} passou a cuidar de mais um grupo enquanto você escolhia: {{groups}}. Escolha quem cuida dele também. O papel continua.',
    addedRevoke_other:
      '{{name}} passou a cuidar de mais {{count}} grupos enquanto você escolhia: {{groups}}. Escolha quem cuida deles também. O papel continua.',
    changedOffboard:
      'Os grupos de {{name}} mudaram enquanto você escolhia. Confira as escolhas. Nada foi desligado.',
    changedRevoke:
      'Os grupos de {{name}} mudaram enquanto você escolhia. Confira as escolhas. O papel continua.',
  },
  propose: {
    title: 'Propor papel',
    group: 'Grupo',
    groupLine: '{{role}} · dono {{owner}}',
    noGroups: 'Não há grupo em que você possa propor papel.',
    submit: 'Enviar proposta',
    sentPending: 'Proposta enviada. Ela vale 24 h esperando a aprovação.',
    sentActive: 'Papel concedido.',
  },
  groups: {
    title: 'Grupos',
    people_zero: 'nenhuma pessoa',
    people_one: '{{count}} pessoa',
    people_other: '{{count}} pessoas',
    waiting: '{{count}} aguardando',
    owner: 'dono {{name}}',
    noOwner: 'sem quem cuida',
    create: 'Novo grupo',
    empty: 'Nenhum grupo ainda.',
  },
  group: {
    title: 'Grupo',
    all: 'todos',
    owner: 'Dono: {{name}} · {{role}}',
    roleSection: 'Papel do grupo',
    role: 'Papel',
    locales: 'Idiomas',
    destinations: 'Destinos',
    review: 'Revisão',
    reviewValue: 'a cada 3 meses, pelo dono',
    people: 'Pessoas · {{count}}',
    personSince: 'desde {{date}}',
    personTemporary: 'desde {{since}} · temporário até {{date}}',
    personOnboarding: 'no primeiro acesso',
    invite: 'Convidar',
    inviteToGroup: 'Convidar para o grupo',
    edit: 'Editar',
    empty: 'Ninguém neste grupo ainda.',
    chooseOwner: 'Escolher quem cuida',
    gap: {
      temporaryEnded:
        'O acesso temporário de {{name}} como {{role}} terminou em {{date}}, e ninguém cuida deste grupo.',
      notReviewed:
        'O papel {{role}} de {{name}} terminou em {{date}} sem ser revisado, e ninguém cuida deste grupo.',
      roleTraining:
        'O treinamento de {{name}} como {{role}} não foi feito, e ninguém cuida deste grupo.',
      roleEnded:
        'O papel {{role}} de {{name}} foi encerrado em {{date}}, e ninguém cuida deste grupo.',
      firstAccess: '{{name}} ainda está no primeiro acesso, e ninguém cuida deste grupo.',
      offboarded: 'Quem cuidava deste grupo saiu da equipe, e ninguém cuida dele.',
      other: '{{name}} não pode mais cuidar de grupos, e ninguém cuida deste.',
    },
    gapRule:
      'Até você escolher, só o Administrador de acesso e o Responsável põem pessoas e fazem a revisão.',
    gapRuleViewer:
      'Até o Administrador de acesso escolher, só ele e o Responsável põem pessoas e fazem a revisão.',
  },
  groupForm: {
    createTitle: 'Novo grupo',
    editTitle: 'Editar grupo',
    name: 'Nome',
    role: 'Papel',
    rolePlaceholder: 'Escolha o papel',
    locales: 'Idiomas',
    destinations: 'Destinos',
    allDestinations: 'Todos',
    owner: 'Dono do grupo',
    ownerPlaceholder: 'Escolha quem cuida',
    ownerHint: 'Quem cuida do grupo: põe pessoas, convida e faz a revisão a cada 3 meses.',
    submitCreate: 'Criar grupo',
    submitEdit: 'Salvar',
    created: 'Grupo criado.',
    saved: 'Grupo salvo.',
  },
  destinations: {
    jericoacoara: 'Jericoacoara',
    prea: 'Preá',
    'barrinha-de-baixo': 'Barrinha de Baixo',
  },
  roles: {
    title: 'Papéis',
    footer: 'Papéis são definidos no código; o console só concede.',
    layers: {
      '1': 'Camada 1 · linha de frente',
      '2': 'Camada 2 · especialistas',
      '3': 'Camada 3 · líderes',
      '4': 'Camada 4 · governança e apoio',
    },
  },
  role: {
    layers: {
      '1': 'Camada 1 · linha de frente',
      '2': 'Camada 2 · especialista',
      '3': 'Camada 3 · líder',
      '4': 'Camada 4 · governança e apoio',
    },
    can: 'Pode',
    forwards: 'Passa adiante para',
    proposer: 'Quem concede',
    approver: 'Aprovação',
    review: 'Revisão',
    reviewValue: 'a cada 3 meses, pelo dono do grupo',
    requires: 'Exige',
  },
  roleNames: {
    support1: 'Atendimento 1',
    moderation: 'Moderação',
    catalogEditor: 'Editor de catálogo',
    support2: 'Atendimento 2',
    trustAnalyst: 'Analista de confiança',
    financeAnalyst: 'Analista financeiro',
    partnerships: 'Parcerias',
    supportLead: 'Líder de atendimento',
    trustLead: 'Líder de confiança',
    financeApprover: 'Aprovador financeiro',
    partnershipsLead: 'Líder de parcerias',
    catalogLead: 'Líder de catálogo',
    communicationsLead: 'Líder de comunicação',
    accessAdmin: 'Administrador de acesso',
    privacy: 'Privacidade',
    legal: 'Jurídico',
    auditor: 'Auditor',
    data: 'Dados',
    opsEngineer: 'Operação técnica',
    quality: 'Qualidade',
    planning: 'Planejamento',
    communications: 'Comunicação',
  },
  ownerRole: 'Responsável do produto',
  ownerRoleShort: 'Responsável',
  permissions: {
    'case.read': 'ver os casos da fila',
    'case.claim': 'pegar casos da fila',
    'case.reply': 'responder na conversa do caso',
    'case.requestInfo': 'pedir informação a quem abriu o caso',
    'case.decide': 'decidir casos',
    'case.forward': 'passar casos adiante',
    'case.assign': 'atribuir casos a outras pessoas',
    'case.approve': 'aprovar decisões acima da alçada',
    'case.reopen': 'reabrir casos',
    'case.recordContact': 'registrar contato fora da conversa',
    'record.read': 'abrir fichas com caso ligado, com dados mascarados',
    'record.readWithoutCase': 'abrir fichas sem caso, com motivo',
    'record.reveal': 'revelar um campo mascarado, com motivo, por 5 minutos',
    'record.readAccessLog': 'ver quem abriu cada ficha',
    'refund.decide': 'decidir reembolso dentro da alçada',
    'ticket.returnManually': 'devolver ingresso pela equipe',
    'refund.retry': 'tentar de novo um reembolso que falhou',
    'debt.forgive': 'perdoar dívida dentro da alçada',
    'penalty.waive': 'cancelar multa por força maior dentro da alçada',
    'dispute.evidence': 'montar o pacote de provas de uma contestação',
    'payout.read': 'consultar repasses',
    'reconciliation.read': 'ver a conciliação com o Stripe',
    'revenue.read': 'ver a receita e as taxas',
    'money.approve': 'aprovar decisões de dinheiro acima da alçada',
    'verification.decide': 'decidir verificações de estabelecimento',
    'listingClaim.decide': 'decidir pedidos de "Sou o dono"',
    'report.decide': 'decidir denúncias',
    'watchlist.manage': 'cuidar da lista de observação',
    'partner.suspend.propose': 'propor suspensão de parceiro',
    'partner.suspend.approve': 'aprovar suspensão de parceiro',
    'buyer.block': 'bloquear comprador por fraude confirmada',
    'buyer.unblock': 'desbloquear comprador',
    'session.revoke': 'tirar uma conta de todos os aparelhos',
    'catalog.edit': 'criar e editar itens do Use Guide',
    'catalog.publish': 'publicar itens do Use Guide',
    'featured.manage': 'cuidar dos destaques',
    'destination.manage': 'cuidar dos destinos',
    'catalogBulk.approve': 'aprovar mudanças em massa no catálogo',
    'partner.read': 'ver a ficha dos parceiros',
    'partner.notify': 'mandar aviso a um parceiro',
    'plan.read': 'ver os planos',
    'plan.price.propose': 'propor mudança de preço de plano',
    'forceMajeure.decide': 'decidir força maior',
    'notice.write': 'escrever avisos aos parceiros',
    'notice.approveBroad': 'aprovar avisos para vários parceiros',
    'macro.write': 'escrever respostas prontas',
    'macro.approve': 'aprovar respostas prontas',
    'procedure.write': 'escrever procedimentos',
    'procedure.approve': 'aprovar procedimentos',
    'quality.review': 'revisar casos decididos',
    'quality.readTeam': 'ver as notas de qualidade da equipe',
    'schedule.manage': 'cuidar dos turnos',
    'routing.propose': 'propor regras de distribuição',
    'reports.read': 'ver relatórios',
    'reports.export': 'exportar relatórios sem dado pessoal',
    'reports.exportPersonal.approve': 'aprovar exportação com dado pessoal',
    'ops.read': 'ver a saúde do sistema',
    'ops.reprocess': 'reprocessar avisos de pagamento do Stripe',
    'ops.runJob': 'rodar jobs sem dinheiro',
    'incident.manage': 'cuidar de incidentes',
    'config.read': 'ler as regras vigentes',
    'config.propose': 'propor mudança na configuração da operação',
    'config.approve': 'aprovar mudança na configuração da operação',
    'staff.read': 'ver as pessoas da equipe',
    'staff.invite': 'convidar pessoas',
    'staff.offboard': 'desligar pessoas',
    'grant.request': 'propor papéis',
    'grant.approve': 'aprovar papéis',
    'group.manage': 'criar grupos e cuidar deles',
    'accessReview.run': 'organizar a revisão de acessos',
    'breakGlass.request': 'pedir acesso de emergência',
    'breakGlass.confirm': 'confirmar acesso de emergência',
    'org.manage': 'cuidar das organizações',
    'audit.read.own': 'ver as próprias ações na Auditoria',
    'audit.read.area': 'ver a Auditoria da área',
    'audit.read.all': 'ver a Auditoria inteira',
    'audit.export': 'exportar a Auditoria',
    'privacy.subject.handle': 'atender pedidos de titulares',
    'privacy.authority.handle': 'atender pedidos de autoridades',
    'privacy.incident.manage': 'cuidar de incidentes com dado pessoal',
  },
  proposers: {
    groupOwner: 'O dono do grupo',
    accessAdmin: 'O Administrador de acesso',
    owner: 'O Responsável do produto',
  },
  approvers: {
    accessAdmin: 'o Administrador de acesso',
    owner: 'o Responsável do produto',
    accessAdminOrOwner: 'o Administrador de acesso ou o Responsável do produto',
  },
  roleParties: {
    groupOwner: 'dono do grupo',
    accessAdmin: 'Administrador de acesso',
    owner: 'Responsável do produto',
    accessAdminOrOwner: 'Administrador de acesso ou Responsável do produto',
    none: 'sem segunda pessoa',
  },
  trainingKinds: {
    role: 'treinamento do papel',
    leader: 'treinamento de líder',
    lgpdAdvanced: 'LGPD avançado',
  },
  grants: {
    title: 'Concessões',
    forYou: 'Para você · {{count}}',
    active: 'Ativas',
    ended: 'Encerradas',
    pendingLine: '{{role}} · proposto por {{name}}',
    expiresIn: 'vence {{when}}',
    activeLine: '{{role}} · desde {{date}}',
    activeLineTemporary: '{{role}} · temporário até {{date}}',
    endedLine: '{{role}} · {{status}}',
    endedStatus: { rejected: 'recusada', revoked: 'encerrada', expired: 'vencida' },
    note: 'Ninguém aprova a própria proposta nem papel acima do seu. A proposta não muda depois de enviada e vale 24 h; vencida, volta para quem propôs.',
    empty: 'Nada nesta lista.',
  },
  decide: {
    title: 'Aprovar concessão',
    person: 'Pessoa',
    role: 'Papel',
    group: 'Grupo',
    scope: 'Escopo',
    access: 'Acesso',
    accessPermanent: 'sem data de fim · revisão a cada 3 meses',
    accessTemporary: 'temporário · até {{date}}, 23h59',
    proposedBy: 'Proposto por',
    proposedValue: '{{name}} · {{when}}',
    reason: 'Motivo',
    decision: 'Decisão',
    approve: 'Aprovar',
    reject: 'Recusar',
    approved: 'Concessão aprovada.',
    rejected: 'Concessão recusada.',
    cannotDecide: 'Esta concessão espera outra pessoa: quem propõe não aprova.',
  },
  selfApprove: {
    heading: 'Aprovar a sua proposta?',
    body: 'Hoje só você aprova {{role}}. Confirme a senha e o código do app autenticador; a Auditoria marca que você aprovou sozinho.',
    submit: 'Confirmar e aprovar',
  },
  invites: {
    title: 'Convites',
    open: 'Abertos · {{count}}',
    accepted: 'Aceitos',
    revoked: 'Cancelados',
    expires: '{{group}} · vence {{when}}',
    expired: '{{group}} · vencido',
    acceptedOn: '{{group}} · aceito {{when}}',
    revokedLine: '{{group}} · cancelado',
    note: 'Convites, aceitos ou não, são apagados 30 dias depois de vencer. A Auditoria guarda o registro, sem e-mail.',
    cancel: 'Cancelar convite',
    empty: 'Nenhum convite nesta lista.',
  },
  inviteForm: {
    title: 'Convidar pessoa',
    email: 'E-mail de trabalho',
    group: 'Grupo',
    groupLine: '{{group}} ({{role}})',
    note: 'Nota',
    info: 'O link vale uma vez, por 72 h. A pessoa cria a senha, confirma o e-mail, ativa o app autenticador e faz os treinamentos antes de usar o console.',
    submit: 'Criar convite',
    noGroups: 'Não há grupo para o qual você possa convidar.',
  },
  inviteCreated: {
    title: 'Convite criado',
    heading: 'Envie o link para {{email}}',
    body: 'Pelo canal que preferir. Vale uma vez, até {{when}}.',
    copy: 'Copiar link',
    copied: 'Link copiado',
    warn: 'O link aparece só agora. Se perder, cancele o convite e crie outro.',
    done: 'Pronto',
  },
  revokeInvite: {
    heading: 'Cancelar o convite?',
    body: 'O link deixa de valer na hora. Se precisar, crie outro convite.',
    submit: 'Cancelar convite',
    done: 'Convite cancelado.',
  },
  access: {
    label: 'Acesso',
    permanent: 'Sem data de fim',
    temporary: 'Temporário',
    permanentHint: 'O dono do grupo revisa a cada 3 meses.',
    until: 'Até',
    untilHint: 'Termina às 23h59 (Brasília) desse dia. No máximo 180 dias.',
  },
  review: {
    title: 'Revisão de acessos',
    period: '{{month}} · termina {{day}}, 23h59',
    progress_one: '{{done}} de {{total}} feitas · falta {{count}}',
    progress_other: '{{done}} de {{total}} feitas · faltam {{count}}',
    progressDone: 'Tudo revisado: {{total}} de {{total}}',
    rule: 'O que não for revisado até {{day}}, 23h59 (Brasília), termina sozinho. Quem entrou há menos de 30 dias fica para a próxima revisão.',
    groupLabel: '{{group}} · {{role}}',
    left_one: 'falta {{count}}',
    left_other: 'faltam {{count}}',
    since: 'desde {{date}}',
    temporary: 'temporário até {{date}}',
    trainingDone: 'treinamento em dia',
    trainingMissing: 'treinamento não feito',
    ownedGroups_one: 'cuida de {{count}} grupo',
    ownedGroups_other: 'cuida de {{count}} grupos',
    kept: 'mantida',
    keptAnnounce: 'Mantida: {{name}} · {{role}}',
    keep: 'Manter',
    keepLabel: 'Manter {{role}} de {{name}}',
    remove: 'Tirar',
    removeLabel: 'Tirar {{role}} de {{name}}',
    closedTitle: 'Nenhuma revisão aberta',
    closedBody: 'A próxima abre em 1º de {{month}} e fica aberta por 14 dias.',
    emptyTitle: 'Ninguém para revisar',
    emptyBody: 'Nos seus grupos, ninguém entra nesta revisão.',
    doneStat: 'Feitas',
    doneValue: '{{done}} de {{total}}',
    whenToday: 'hoje',
    onDate: 'em {{date}}',
    table: {
      person: 'Pessoa',
      group: 'Grupo',
      role: 'Papel',
      since: 'Desde',
      end: 'Fim',
      training: 'Treinamento',
      review: 'Revisão',
      trainingOk: 'em dia',
      trainingMissing: 'falta',
    },
  },
  reviewRemove: {
    heading: 'Tirar {{role}} de {{name}}?',
    body: '{{name}} perde o papel na hora e sai do grupo {{group}}. Os outros papéis continuam.',
    submit: 'Tirar agora',
    done: 'Papel tirado.',
  },
  audit: {
    scopeLabel: 'Quais entradas',
    own: 'Minhas',
    area: 'Da área',
    all: 'Todas',
    areaLabel: 'Área',
    allAreas: 'Todas as áreas',
    empty: 'Nenhuma entrada ainda.',
  },
  auditEntry: {
    title: 'Entrada da Auditoria',
    who: 'Quem',
    what: 'O quê',
    target: 'Alvo',
    reason: 'Motivo',
    note: 'Nota',
    when: 'Quando',
    from: 'De onde',
    session: 'acesso {{code}}',
    requestId: 'requestId',
    keptUntil: 'Guardado até',
    marks: 'Marcas',
    flags: {
      noSecondPerson: 'sem segunda pessoa',
      stepUp: 'código pedido de novo',
      onOffboard: 'no desligamento',
      onRoleEnd: 'ao encerrar papel',
      onReviewRemove: 'ao tirar na revisão',
    },
  },
  auditTable: {
    when: 'Quando',
    who: 'Quem',
    role: 'Papel',
    what: 'O quê',
    target: 'Alvo',
    reason: 'Motivo',
    from: 'De onde',
  },
  auditActions: {
    'case.open': 'Abriu atendimento',
    'case.claim': 'Assumiu atendimento',
    'case.release': 'Devolveu atendimento à fila',
    'case.reply': 'Respondeu atendimento',
    'case.forward': 'Passou atendimento adiante',
    'case.reopen': 'Reabriu atendimento',
    'case.incident': 'Avisou falha do app',
    'case.incident.fixed': 'Corrigiu falha do app',
    'case.return.ask': 'Pediu a devolução do ingresso',
    'case.return.manual': 'Devolveu ingresso pela equipe',
    'case.refund.request': 'Pediu aprovação de reembolso',
    'case.refund.appFailure': 'Devolveu o valor por falha do app',
    'case.pix.request': 'Pediu aprovação de pagamento por Pix',
    'case.pix.approve': 'Aprovou pagamento por Pix',
    'case.pix.decline': 'Recusou pagamento por Pix',
    'case.pix.reveal': 'Viu chave Pix',
    'case.pix.paid': 'Registrou pagamento por Pix',
    'case.pix.askAnother': 'Pediu outra chave Pix',
    'case.dispute.defend': 'Enviou defesa ao banco',
    'case.dispute.accept': 'Aceitou contestação',
    'case.dispute.conclude': 'Concluiu contestação',
    'case.outsideRefund.cancel': 'Cancelou compra já reembolsada fora do app',
    'case.outsideRefund.keep': 'Manteve compra reembolsada fora do app',
    'case.outsideRefund.payPartner': 'Decidiu pagar o parceiro por Pix',
    'case.payment.return': 'Devolveu pagamento sem compra',
    'case.refund.retry': 'Tentou a devolução de novo',
    'case.contact': 'Registrou contato',
    'record.search': 'Buscou pessoa',
    'record.open': 'Abriu ficha da compra',
    'record.open.blocked': 'Tentou abrir ficha ligada à própria conta',
    'staff.invite.create': 'Criou convite',
    'staff.invite.accept': 'Aceitou o convite',
    'staff.invite.revoke': 'Cancelou convite',
    'staff.grant.propose': 'Propôs concessão',
    'staff.grant.approve': 'Aprovou concessão',
    'staff.grant.reject': 'Recusou concessão',
    'staff.grant.activate': 'Concedeu papel',
    'staff.grant.revoke': 'Encerrou papel',
    'staff.grant.keep': 'Manteve concessão',
    'staff.grant.lapse': 'Concessão terminou sozinha',
    'staff.group.create': 'Criou grupo',
    'staff.group.update': 'Editou grupo',
    'staff.group.owner': 'Trocou o dono do grupo',
    'staff.member.offboard': 'Desligou',
    'staff.member.activate': 'Concluiu o primeiro acesso',
    'staff.declarations.update': 'Atualizou as contas declaradas',
    'staff.sessions.revoke': 'Saiu de todos os aparelhos',
    'staff.owner.bootstrap': 'Conta do Responsável criada',
    'staff.owner.revoke': 'Tirou o papel de Responsável',
    'staff.onboarding.confidentiality': 'Aceitou o termo',
    'staff.onboarding.lgpdTraining': 'Concluiu a LGPD',
    'staff.onboarding.roleTraining': 'Concluiu o treinamento',
    unknown: 'Ação {{code}}',
  },
  auditGrantActions: {
    propose: 'Propôs {{role}}',
    approve: 'Aprovou {{role}}',
    reject: 'Recusou {{role}}',
    activate: 'Concedeu {{role}}',
    revoke: 'Encerrou {{role}}',
    keep: 'Manteve {{role}}',
    lapse: '{{role}} terminou sozinho',
  },
  auditSystem: { name: 'Use Guide', role: 'automático' },
  auditTargets: {
    forPerson: 'para {{name}}',
    group: 'grupo {{name}}',
    version: 'versão {{version}}',
    personRole: '{{name}} → {{role}}',
    withId: '{{type}} #{{id}}',
    groupOwner: 'grupo {{group}} · para {{name}}',
  },
  auditTargetTypes: {
    staffMember: 'pessoa',
    staffGrant: 'concessão',
    staffGroup: 'grupo',
    staffInvite: 'convite',
    case: 'atendimento',
    purchase: 'compra',
    search: 'busca',
  },
  auditSearch: { username: 'por @', email: 'por e-mail', phone: 'por telefone', name: 'por nome' },
  auditAreas: {
    access: 'Acesso',
    support: 'Atendimento',
    trust: 'Confiança',
    finance: 'Financeiro',
    partners: 'Parceiros',
    catalog: 'Catálogo',
    communication: 'Comunicação',
    privacy: 'Privacidade',
    ops: 'Sistema',
    config: 'Configuração',
  },
  reasons: {
    proposal: {
      newMember: 'Pessoa nova',
      roleChange: 'Mudança de papel',
      coverage: 'Cobertura da equipe',
      project: 'Projeto',
      other: 'Outro',
    },
    rejection: {
      notNeeded: 'Não precisa',
      insufficientJustification: 'Justificativa insuficiente',
      separationOfDuties: 'Conflito de funções',
      other: 'Outro',
    },
    approval: { justified: 'Justificado', other: 'Outro' },
    revocation: {
      roleChange: 'Mudou de papel',
      leftGroup: 'Saiu do grupo',
      noLongerNeeded: 'Não precisa mais',
      security: 'Segurança',
      policyViolation: 'Violou uma regra',
      other: 'Outro',
    },
    offboarding: {
      leftCompany: 'Saiu da empresa',
      contractEnded: 'Fim do contrato',
      security: 'Segurança',
      policyViolation: 'Violou uma regra',
      other: 'Outro',
    },
    inviteRevocation: {
      wrongEmail: 'E-mail errado',
      notNeeded: 'Não precisa mais',
      security: 'Segurança',
      other: 'Outro',
    },
    review: { stillNeeded: 'Ainda precisa', notReviewed: 'Não revisado até o fim' },
    recordBlocked: { conflict: 'Conta ligada a quem abriu' },
  },
  errors: {
    CASE_NOT_FOUND: 'Atendimento não encontrado.',
    CASE_FORBIDDEN: 'Este caso está em outra fila.',
    CONFLICT_OF_INTEREST: 'Este caso é ligado a uma conta sua. Outra pessoa precisa cuidar dele.',
    CASE_NOT_YOURS: 'Assuma o caso antes de agir.',
    CASE_ALREADY_CLAIMED: 'Outra pessoa assumiu este caso.',
    CASE_RESOLVED: 'Este caso já foi resolvido.',
    CASE_REOPEN_ENDED: 'O prazo de 7 dias para reabrir terminou.',
    CASE_QUEUE_INVALID: 'O caso não pode ir para esta fila.',
    RETURN_ALREADY_ASKED: 'A devolução deste ingresso já foi pedida.',
    RETURN_NOT_ASKED: 'Não há pedido de devolução neste caso.',
    RETURN_STILL_OPEN: 'O prazo de quem recebeu ainda não terminou.',
    RETURN_TOO_LATE: 'O evento já começou: não há como pedir a devolução.',
    RETURN_SAME_PERSON: 'Quem pediu a devolução não a executa. Devolva o caso à fila.',
    REFUND_ABOVE_LIMIT: 'O valor passa da sua alçada. Passe o caso adiante.',
    REFUND_NOT_AVAILABLE:
      'Esta compra não pode ser devolvida por inteiro: já foi usada, reembolsada ou repassada.',
    REFUND_SAME_PERSON: 'Outra pessoa precisa aprovar este reembolso.',
    RECOVERY_NOT_FOUND: 'Pagamento não encontrado.',
    RECOVERY_WRONG_STEP: 'Este pagamento já está em outra etapa. Confira o caso.',
    RECOVERY_DISPUTED: 'A compra está em contestação no banco. Espere a decisão.',
    RECOVERY_ALREADY_RETURNED: 'Já existe um reembolso desta compra com este valor.',
    RECOVERY_NOT_RETURNED: 'O valor ainda não voltou ao saldo do Use Guide.',
    RECOVERY_SAME_PERSON: 'Outra pessoa precisa aprovar este pagamento.',
    RECOVERY_CODE_USED: 'Este código já está em outro pagamento. Confira o comprovante.',
    PARTNER_SHARE_NOT_DUE:
      'A parte do parceiro ainda não pode ser paga, ou o valor mudou. Confira o caso.',
    DISPUTE_NOT_FOUND: 'Contestação não encontrada.',
    DISPUTE_WRONG_STEP: 'Esta contestação já está em outra etapa. Confira o caso.',
    DISPUTE_DEFENSE_CLOSED: 'O banco não aceita mais defesa nesta contestação.',
    DISPUTE_WAITS_PARTNER: 'O parceiro ainda está no prazo para contar o que aconteceu.',
    DISPUTE_ABOVE_LIMIT: 'O valor passa da sua alçada. Passe o caso ao Aprovador financeiro.',
    RECORD_NEEDS_CASE: 'Esta compra não tem atendimento. Registre o contato para abrir a ficha.',
    REASON_REQUIRED: 'Escolha o motivo para abrir a ficha.',
    SUBJECT_NOT_FOUND: 'Compra não encontrada.',
    INVITE_ALREADY_PENDING: 'Já existe um convite aberto para este e-mail.',
    SEPARATION_OF_DUTIES: 'Este papel não pode ser somado a outro que a pessoa já tem.',
    VERSION_OUTDATED: 'O texto mudou de versão. Atualize a página e leia de novo.',
    GROUP_OWNER_INVALID: 'O dono do grupo precisa ser líder ou cuidar do acesso.',
    OWNED_GROUPS_CHANGED: 'Os grupos da pessoa mudaram enquanto você escolhia. Escolha de novo.',
    AUDIT_INVALID_CURSOR: 'A lista mudou. Atualize a página.',
    FORBIDDEN: 'Seu papel não permite esta ação.',
    NOT_FOUND: 'Não encontramos. Pode ter mudado; atualize a página.',
    VALIDATION_ERROR: 'Confira os campos e tente de novo.',
    INVALID_INPUT: 'Confira os campos e tente de novo.',
    INVALID_CURSOR: 'A lista mudou. Atualize a página.',
    INVALID_STATE: 'Isto mudou enquanto você olhava. Atualize e tente de novo.',
    STEP_UP_REQUIRED: 'Confirme a sua entrada de novo para continuar.',
    SELF_APPROVAL: 'Ninguém aprova a própria proposta.',
    APPROVAL_EXPIRED: 'A proposta venceu (24 h) e voltou para quem propôs.',
    GRANT_ALREADY_ACTIVE: 'A pessoa já tem este papel.',
    GRANT_ALREADY_PENDING: 'Já existe uma proposta deste papel para a pessoa.',
    GRANT_NOT_PENDING: 'Esta proposta já foi decidida.',
    INVITE_INVALID: 'Este convite não vale mais. Peça um convite novo a quem convidou você.',
    STAFF_ALREADY_EXISTS: 'Já existe uma conta da equipe com este e-mail.',
    TOO_MANY_ACCOUNTS: 'Até 20 contas.',
    END_DATE_INVALID: 'Escolha um dia de amanhã até 180 dias.',
    SELF_REVIEW: 'Ninguém revisa o próprio acesso.',
    REVIEW_CLOSED: 'A revisão já terminou. Atualize a página.',
    NOT_IN_REVIEW: 'Esta concessão não está nesta revisão.',
    MFA_REQUIRED: 'Entre com o código do app autenticador.',
    ONBOARDING_INCOMPLETE: 'Termine o primeiro acesso antes.',
    UNAUTHENTICATED: 'Por segurança, entre de novo.',
    STAFF_UNAVAILABLE: 'O console está indisponível agora. Tente de novo em alguns minutos.',
    RATE_LIMITED: 'Muitas tentativas. Tente de novo em alguns minutos.',
    USERNAME_NOT_FOUND: 'Um dos @ não existe no Use Guide. Confira e tente de novo.',
    USERNAME_INVALID: 'Um dos @ não está no formato do app. Confira e tente de novo.',
    APP_CHECK_REQUIRED: 'Não conseguimos confirmar este navegador. Atualize a página.',
    APP_CHECK_INVALID: 'Não conseguimos confirmar este navegador. Atualize a página.',
    INVALID_CREDENTIALS: 'E-mail ou senha incorretos.',
    INVALID_CODE: 'Código incorreto. Confira e tente de novo.',
    CODE_EXPIRED: 'O código venceu. Peça outro.',
    WEAK_PASSWORD: 'A senha não segue as regras.',
    ACCOUNT_DISABLED: 'Esta conta foi desligada.',
    EMAIL_NOT_VERIFIED: 'Confirme o e-mail antes.',
    INVALID_PHONE: 'Confira o celular, com o código do país.',
    NETWORK: 'Sem internet. Confira a conexão e tente de novo.',
    INTERNAL_ERROR: 'Não foi possível concluir. Tente de novo.',
  },
};
