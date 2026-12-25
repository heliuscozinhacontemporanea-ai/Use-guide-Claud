import type { ConsolePaymentMonitorTranslation } from './consolePaymentMonitor';

export const consolePaymentMonitorFr: ConsolePaymentMonitorTranslation = {
  checks: {
    title: 'Vérification avec Stripe',
    payments_one: '{{total}} paiement',
    payments_other: '{{total}} paiements',
    corrected_one: '{{total}} corrigé',
    corrected_other: '{{total}} corrigés',
    cases_one: '{{total}} dossier',
    cases_other: '{{total}} dossiers',
    toSee_one: '{{total}} à voir',
    toSee_other: '{{total}} à voir',
    allGood: 'tout est bon',
    notToday:
      'Celle d’aujourd’hui n’est pas terminée. Elle a lieu chaque jour à 6 h 10, heure de Brasília.',
    today: 'Aujourd’hui',
    checkedLabel: 'Vérifiés',
    correctedLabel: 'Corrigés tout seuls',
    correctedHint: 'payés sans confirmation dans l’application',
    forTeam: 'Pour l’équipe',
    becameCase: 'dossier ouvert',
    lastDays: 'Derniers jours',
    noDays: 'Les vérifications des derniers jours apparaissent ici.',
  },
  found: {
    refund_outside_app: {
      title: 'Remboursement fait hors de l’application',
      text: 'quelqu’un l’a remboursé depuis le tableau de bord Stripe',
    },
    payment_unmatched: {
      title: 'Paiement sans achat',
      text: 'le montant doit revenir à l’acheteur',
    },
  },
  watch: {
    silentTitle: 'Stripe ne prévient plus l’application depuis {{time}}.',
    silentBody: 'L’application cherche les paiements directement dans Stripe.',
    failingTitle:
      'L’application n’arrive plus à recevoir les notifications de Stripe depuis {{time}}.',
    failingBody: 'L’application réessaie toutes les 5 minutes.',
    waiting_one: '{{count}} achat payé n’est pas encore confirmé.',
    waiting_other: '{{count}} achats payés ne sont pas encore confirmés.',
    noneWaiting: 'Aucun achat payé n’est en attente.',
    good: 'Aucune notification de Stripe ne manque. Vérifié : {{when}}.',
    staleTitle: 'La surveillance des notifications ne tourne plus depuis {{time}}.',
    neverTitle: 'La surveillance des notifications n’a pas encore tourné.',
    staleBody:
      'Les chiffres ci-dessous peuvent être anciens. Vérifiez la fonction watchStripeEvents dans Cloud Functions.',
    events: 'Notifications de Stripe',
    last: 'Dernière reçue',
    failures: 'Échecs depuis une heure',
    waitingLabel: 'Achats en attente',
    recovered: 'Confirmés par la recherche',
    inDay: '{{total}} en 24 h',
    todo: 'Que faire',
    case: 'Dossier ouvert',
    caseHint: 'Se ferme tout seul au retour des notifications',
  },
  procedure: {
    page: 'Procédure',
    title: 'Stripe ne prévient plus',
    hint: 'Procédure en 4 étapes',
    intro:
      'En attendant leur retour, l’application cherche les paiements dans Stripe toutes les 5 minutes. Aucun achat payé n’est perdu.',
    steps: {
      endpoint: {
        title: 'Ouvrez l’adresse des notifications dans Stripe',
        text: 'Dans Développeurs, Webhooks. Si l’adresse de l’application est désactivée, réactivez-la.',
      },
      error: {
        title: 'Lisez l’erreur du dernier envoi',
        text: '400 : le secret de l’adresse a changé. 500 : l’application l’a reçue et a échoué. Sans réponse ou 404 : l’application est en panne ou l’adresse est fausse.',
      },
      fix: {
        title: 'Corrigez la cause',
        text: 'Secret modifié : enregistrez le nouveau dans STRIPE_WEBHOOK_SECRET, dans Secret Manager, et redémarrez Cloud Run. Panne de l’application : cherchez l’erreur dans les journaux de Cloud Run.',
      },
      resend: {
        title: 'Renvoyez une notification et vérifiez ici',
        text: 'Dans Stripe, renvoyez le dernier envoi. En 5 minutes au plus, l’alerte et le dossier se ferment tout seuls.',
      },
    },
  },
};
