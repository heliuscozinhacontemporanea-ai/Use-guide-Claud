import type { TicketWalletTranslation } from './ticketWalletResources';

export const ticketWalletFr: TicketWalletTranslation = {
  title: 'Billets',
  tabsLabel: 'Billets par date',
  loadError: 'Impossible de charger vos billets.',
  loading: 'Chargement de vos billets…',
  tabs: { upcoming: 'À venir ({{count}})', past: 'Passés ({{count}})' },
  emptyUpcoming: 'Aucun billet à venir. Les billets que vous achetez apparaissent ici.',
  emptyPast: 'Aucun billet pour les événements passés.',
  session: 'Date et heure : {{date}}',
  pass: {
    title: 'Billet',
    position: 'Billet {{number}} sur {{total}}',
    name: 'Nom',
    date: 'Date',
    loading: 'Chargement du QR code…',
  },
  code: {
    title: 'Code de sécurité',
    label: 'Code de sécurité {{code}}',
    warning: 'Montrez-le seulement à l’entrée. N’envoyez ce code à personne.',
    notYet: 'Le code de sécurité apparaît le jour de l’événement, à partir de {{date}}.',
  },
  order: 'Achat {{number}}',
  actions: {
    showQr: 'Voir le QR',
    transfer: 'Transférer',
    return: 'Rendre',
  },
  swap: {
    action: 'Un problème avec le QR code ?',
    title: 'Remplacer le QR code ?',
    message:
      'À utiliser si quelqu’un a vu ou copié votre QR code. Le QR et le code actuels ne fonctionnent plus, et vous ne pouvez le faire qu’une fois. Si l’entrée est hors ligne, l’ancien QR peut encore passer jusqu’à sa mise à jour : arrivez tôt et montrez votre pièce d’identité si besoin.',
    confirm: 'Remplacer le QR code',
  },
  ticketStatus: {
    reserved: 'Réservé',
    issued: 'Émis',
    checked_in: 'Utilisé',
    transferred: 'Transféré',
    disputed: 'En litige',
    refund_pending: 'Remboursement en cours',
    refunded: 'Remboursé',
    canceled: 'Annulé',
    void: 'Invalide',
    expired: 'Expiré',
  },
  feedback: {
    qrSwapped: 'QR code remplacé. L’ancien et l’ancien code ne sont plus valables.',
    refundRequested: 'Billet rendu. Le remboursement revient sur le même moyen de paiement.',
  },
  errors: {
    qr: 'Impossible de générer le QR code.',
    qrSwap: 'Impossible de remplacer le QR code.',
    refund: 'Impossible de rendre le billet. Réessayez.',
  },
};
