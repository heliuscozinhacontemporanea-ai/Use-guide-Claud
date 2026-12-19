import { partnerSignupDetailsFr } from './partnerSignupDetailsResources.fr';
import { partnerSignupErrorsFr } from './partnerSignupErrorResources.fr';
import type { PartnerSignupTranslation } from './partnerSignupResources';

export const partnerSignupFr: PartnerSignupTranslation = {
  details: partnerSignupDetailsFr,
  errors: partnerSignupErrorsFr,
  yes: 'Oui',
  no: 'Non',
  presentation: {
    title: 'Votre activité sur Use Guide',
    subtitle:
      'Un guide fait pour les voyageurs, avec de la place pour montrer le meilleur de vous et bien les accueillir du début à la fin.',
    visibilityTitle: 'Vu par ceux qui voyagent',
    visibilityText:
      'Votre activité dans le guide, la recherche et la carte, en portugais, anglais et français.',
    paymentTitle: 'Ventes avec paiement sécurisé',
    paymentText: 'Pix ou carte dans l’app, avec confirmation automatique pour vous et le client.',
    panelTitle: 'Tout dans un seul tableau de bord',
    panelText: 'Agenda, contrôle des entrées, avis et rapports, sur le téléphone.',
    trustTitle: 'De la confiance pour les acheteurs',
    trustText:
      'Les établissements vérifiés montrent aux voyageurs qu’ils peuvent compter sur vous.',
    start: 'Commencer l’inscription',
    footnote:
      'L’inscription est rapide, et le tableau de bord montre chaque étape jusqu’à vos premières ventes.',
  },
  categories: {
    hotel: 'Hébergement',
    restaurant: 'Restaurant',
    sight: 'Attraction',
    tour: 'Excursions',
    transfer: 'Transferts',
    rental: 'Locations',
    producer: 'Événements',
  },
  step2: {
    instagramPlaceholder: '@votreactivite',
    booking: 'Lien de réservation',
    bookingPlaceholder: 'Votre annonce sur les sites de réservation',
  },
  step1: {
    question: 'Que proposez-vous ?',
    lockedCategory: 'La catégorie ne change plus après l’inscription.',
  },
};
