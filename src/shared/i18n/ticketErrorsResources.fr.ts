import type { TicketErrorsTranslation } from './ticketErrorsResources';

export const ticketErrorsFr: TicketErrorsTranslation = {
  SERVICE_UNAVAILABLE:
    'Le service est indisponible pour le moment. Réessayez dans quelques minutes.',
  PAYMENT_DISPUTED:
    'Cet achat a été contesté auprès de la banque. Le remboursement dépend de sa décision.',
  TERMS_NOT_ACCEPTED: 'Acceptez les conditions pour continuer.',
  EVENT_DATE_NOT_ON_SALE: 'Cette date n’est pas en vente. Choisissez-en une autre.',
  SALES_NOT_STARTED: 'Les ventes pour cette date n’ont pas encore commencé.',
  SALES_ENDED: 'Les ventes pour cette date sont terminées.',
  LOT_NOT_FOUND: 'Ce type de billet n’existe plus. Actualisez la page.',
  LOT_NOT_ON_SALE: 'Ce billet n’est pas en vente pour le moment. Choisissez-en un autre.',
  PAYMENT_ALREADY_STARTED:
    'Le paiement de l’achat précédent a déjà été effectué ou est en cours d’analyse par la banque. Vérifiez vos Achats avant d’acheter à nouveau.',
  LOT_SOLD_OUT: 'Ce billet est épuisé. Choisissez-en un autre.',
  LOT_QUANTITY_OUT_OF_RANGE:
    'La quantité est hors de la limite par commande de ce billet. Modifiez la quantité.',
  NOT_ENOUGH_TICKETS: 'Il n’y a pas assez de billets pour cette quantité. Choisissez-en moins.',
  TICKET_LIMIT_REACHED:
    'La quantité dépasse la limite par personne pour cette date, en comptant les billets que vous avez déjà et ceux en attente de paiement dans Achats.',
  ORDER_EXPIRED: 'Le délai de paiement est écoulé. Choisissez à nouveau les billets.',
  LATE_PAYMENT_REJECTED: 'Le paiement est arrivé après le délai et sera remboursé.',
  PAYMENT_MISMATCH: 'Ce paiement ne correspond pas à cette commande et sera remboursé.',
  ORDER_CANCELED: 'Cette commande a été annulée. Passez une nouvelle commande.',
  ORGANIZER_NOT_SELLING: 'Cet organisateur ne vend pas de billets pour le moment.',
  ORGANIZER_NOT_VERIFIED: 'Cet organisateur n’est pas encore autorisé à vendre des billets.',
  USE_GUIDE_EVENT_NOT_SOLD: 'Les événements de Use Guide ne vendent pas de billets dans l’app.',
  LOT_ABOVE_CAPACITY:
    'La quantité du lot dépasse la capacité de la date. Réduisez la quantité ou augmentez la capacité.',
  LOT_BELOW_SOLD: 'La quantité ne peut pas être inférieure aux billets déjà vendus ou réservés.',
  CONTACT_IN_TEXT:
    'Retirez du texte les téléphones, e-mails, liens, @ et clés Pix : le contact se fait dans l’application.',
  ABSORB_PRICE_TOO_LOW:
    'L’un des prix est trop bas pour que vous payiez les frais de service. Augmentez le prix ou laissez les frais à l’acheteur.',
  LOT_PRICE_LOCKED:
    'Ce lot a déjà des ventes : son prix ne peut plus changer. Créez un nouveau lot.',
  LOT_SALES_PERIOD_INVALID: 'La fin des ventes doit être après le début.',
  TICKET_NOT_FOUND: 'Aucun billet trouvé pour ce QR code.',
  TICKET_WRONG_DATE: 'Ce billet est pour une autre date de l’événement.',
  TICKET_ALREADY_CHECKED_IN: 'Ce billet est déjà entré.',
  TICKET_NOT_VALID: 'Ce billet n’est plus valable : il a été annulé, remboursé ou transféré.',
  TICKET_DISPUTED:
    'L’achat de ce billet a été contesté auprès de la banque. L’entrée est suspendue jusqu’à la décision.',
  QR_INVALID:
    'QR code non valable ou expiré. Demandez à la personne de rouvrir le billet dans l’app.',
  QR_REPLACED: 'Ce QR code a été remplacé. Demandez le QR code actuel du billet.',
  CHECK_IN_CODE_WRONG: 'Code incorrect. Vérifiez-le et saisissez-le à nouveau.',
  CHECK_IN_CODE_CLOSED: 'L’entrée par code n’est pas ouverte pour cette date en ce moment.',
  CHECK_IN_CODE_LOCKED:
    'Trop de codes incorrects. Scannez le QR code ou réessayez dans 15 minutes.',
  OFFLINE_LIST_SALES_OPEN: 'La liste hors ligne est disponible après la fin des ventes dans l’app.',
  OFFLINE_LIST_TOO_EARLY:
    'Vous pouvez préparer la liste hors ligne à partir de 24 heures avant le début.',
  OFFLINE_LIST_ENDED: 'L’entrée pour cette date est terminée.',
  OFFLINE_LIST_NOT_FOUND:
    'La liste hors ligne de cet appareil n’est plus valable. Touchez Mettre à jour la liste.',
  OFFLINE_LIST_INACTIVE:
    'La liste hors ligne de cet appareil n’est plus valable. Touchez Mettre à jour la liste.',
  TICKET_QR_UNAVAILABLE: 'Ce billet n’a plus de QR code : il a été utilisé, annulé ou transféré.',
  QR_ALREADY_SWAPPED:
    'Le QR code de ce billet a déjà été remplacé une fois et ne peut plus l’être.',
  COURTESY_NOT_TRANSFERABLE: 'Billet offert personnel : il ne peut pas être transféré.',
  TRANSFER_TICKET_NOT_VALID: 'Vous ne pouvez transférer qu’un billet pas encore utilisé.',
  TRANSFER_NOT_ALLOWED: 'Cet événement ne permet pas de transférer les billets.',
  TRANSFER_EVENT_CLOSED:
    'Cette date est terminée ou annulée : le billet ne peut plus être transféré.',
  TRANSFER_TOO_LATE: 'Le délai pour transférer ce billet est dépassé.',
  TRANSFER_NOT_RECEIVED:
    'Ce billet ne vient pas d’une autre personne : il n’y a personne à qui le rendre.',
  REFUND_NOT_IN_POLICY: 'Selon la politique de cet événement, l’annulation n’est plus remboursée.',
  REFUND_ORDER_NOT_PAID: 'Seule une commande payée peut être remboursée.',
  REFUND_WHOLE_ORDER_ONLY: 'Le remboursement porte sur toute la commande, pas sur un seul billet.',
  REFUND_ALREADY_REQUESTED: 'Le remboursement a déjà été demandé ou effectué.',
  REFUND_TICKET_USED:
    'Un billet de cette commande a déjà été utilisé et ne peut pas être remboursé.',
  REFUND_AMOUNT_UNAVAILABLE:
    'Impossible de calculer le remboursement. Contactez l’Assistance, dans Paramètres.',
};
