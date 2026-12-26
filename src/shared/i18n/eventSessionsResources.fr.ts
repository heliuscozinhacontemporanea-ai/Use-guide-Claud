import type { EventSessionsTranslation } from './eventSessionsResources';

export const eventSessionsFr: EventSessionsTranslation = {
  loading: 'Chargement des dates de l’événement…',
  loadError:
    'Impossible de charger les dates de cet événement. Fermez et rouvrez l’éditeur avant d’enregistrer.',
  title: 'Dates de l’événement',
  add: 'Ajouter une date',
  session: 'Date {{n}}',
  remove: 'Supprimer {{session}}',
  locked:
    'Date avec ventes ou invitations : annulez-la ou reportez-la depuis la fiche de la date, sur la page de l’événement.',
  startsAt: 'Début',
  endsAt: 'Fin',
  capacity: 'Capacité maximale',
  salesEndsAt: 'Ventes dans l’app jusqu’à',
  salesEndsHint:
    'Nous suggérons 2 h avant le début. Après cet horaire, la liste d’entrée hors ligne peut être préparée.',
  lotDates: {
    button: 'Dates de vente',
    buttonAria: 'Dates de vente du lot {{name}}',
    title: 'Dates de vente · {{name}}',
    hint: 'Heure du lieu de l’événement. Sans début, le lot se vend dès maintenant ; sans fin, jusqu’à la clôture des ventes de la date.',
    startsAt: 'Début des ventes',
    endsAt: 'Fin des ventes',
    clear: 'Effacer',
    save: 'Enregistrer les dates',
    saving: 'Enregistrement…',
    saved: 'Dates de vente du lot mises à jour.',
    orderError: 'La fin des ventes doit être après le début.',
    saveError: 'Impossible d’enregistrer les dates. Réessayez.',
    summary: 'Ventes : {{from}} jusqu’{{to}}',
    startsOn: 'du {{when}}',
    endsOn: 'au {{when}}',
    fromNow: 'dès maintenant',
    untilSession: 'à la fin des ventes de la date',
  },
  validation: {
    none: 'Ajoutez au moins une date à l’événement.',
    missingTimes: 'Indiquez le début et la fin de la date {{n}}.',
    endBeforeStart: 'La fin de la date {{n}} doit être après le début.',
    capacity: 'La capacité de la date {{n}} doit être d’au moins 1 personne.',
  },
};
