import type { TicketErrorsTranslation } from './ticketErrorsResources';

export const ticketErrorsEn: TicketErrorsTranslation = {
  SERVICE_UNAVAILABLE: 'The service is unavailable right now. Try again in a few minutes.',
  PAYMENT_DISPUTED: 'This purchase was disputed with the bank. The refund depends on its decision.',
  TERMS_NOT_ACCEPTED: 'Accept the terms to continue.',
  EVENT_DATE_NOT_ON_SALE: 'This date is not on sale. Choose another one.',
  SALES_NOT_STARTED: 'Sales for this date haven’t started yet.',
  SALES_ENDED: 'Sales for this date have ended.',
  LOT_NOT_FOUND: 'This ticket type no longer exists. Refresh the page.',
  LOT_NOT_ON_SALE: 'This ticket is not on sale right now. Choose another one.',
  PAYMENT_ALREADY_STARTED:
    'The payment for your previous purchase was already made or is being reviewed by the bank. Check Purchases before buying again.',
  LOT_SOLD_OUT: 'This ticket is sold out. Choose another one.',
  LOT_QUANTITY_OUT_OF_RANGE:
    'The quantity is outside the limit per order for this ticket. Change the quantity.',
  NOT_ENOUGH_TICKETS: 'There aren’t enough tickets for this quantity. Choose fewer tickets.',
  TICKET_LIMIT_REACHED:
    'The quantity goes over the limit per person for this date, counting the tickets you already have and those waiting for payment in Purchases.',
  ORDER_EXPIRED: 'The payment time ran out. Choose the tickets again.',
  LATE_PAYMENT_REJECTED: 'The payment arrived after the deadline and will be refunded.',
  PAYMENT_MISMATCH: 'This payment isn’t for this order and will be refunded.',
  ORDER_CANCELED: 'This order was canceled. Place a new order.',
  ORGANIZER_NOT_SELLING: 'This organizer is not selling tickets right now.',
  ORGANIZER_NOT_VERIFIED: 'This organizer is not cleared to sell tickets yet.',
  USE_GUIDE_EVENT_NOT_SOLD: 'Use Guide events don’t sell tickets in the app.',
  LOT_ABOVE_CAPACITY:
    'The tier quantity goes over the date’s capacity. Lower the quantity or raise the capacity.',
  LOT_BELOW_SOLD: 'The quantity can’t be lower than the tickets already sold or reserved.',
  CONTACT_IN_TEXT:
    'Remove phone numbers, emails, links, @ and Pix keys from the text: contact happens in the app.',
  ABSORB_PRICE_TOO_LOW:
    'One of the prices is too low for you to pay the service fee. Raise the price or let the buyer pay the fee.',
  LOT_PRICE_LOCKED: 'This tier already has sales, so its price can’t change. Create a new tier.',
  LOT_SALES_PERIOD_INVALID: 'Sales must end after they start.',
  TICKET_NOT_FOUND: 'No ticket found for this QR code.',
  TICKET_WRONG_DATE: 'This ticket is for another date of the event.',
  TICKET_ALREADY_CHECKED_IN: 'This ticket has already entered.',
  TICKET_NOT_VALID: 'This ticket is no longer valid: it was canceled, refunded or transferred.',
  TICKET_DISPUTED:
    'This ticket’s purchase was disputed with the bank. Entry is on hold until the decision.',
  QR_INVALID: 'Invalid or expired QR code. Ask the person to open the ticket again in the app.',
  QR_REPLACED: 'This QR code was replaced. Ask for the ticket’s current QR code.',
  CHECK_IN_CODE_WRONG: 'Incorrect code. Check it and type it again.',
  CHECK_IN_CODE_CLOSED: 'Entry by code is not open for this date right now.',
  CHECK_IN_CODE_LOCKED: 'Too many wrong codes. Scan the QR code or try again in 15 minutes.',
  OFFLINE_LIST_SALES_OPEN: 'The offline list is available after in-app sales end.',
  OFFLINE_LIST_TOO_EARLY: 'You can prepare the offline list from 24 hours before the start.',
  OFFLINE_LIST_ENDED: 'Entry for this date has ended.',
  OFFLINE_LIST_NOT_FOUND: 'The offline list on this device is no longer valid. Tap Update list.',
  OFFLINE_LIST_INACTIVE: 'The offline list on this device is no longer valid. Tap Update list.',
  TICKET_QR_UNAVAILABLE:
    'This ticket no longer has a QR code: it was used, canceled or transferred.',
  QR_ALREADY_SWAPPED:
    'This ticket’s QR code was already replaced once and can’t be replaced again.',
  COURTESY_NOT_TRANSFERABLE: 'Personal complimentary ticket: it cannot be transferred.',
  TRANSFER_TICKET_NOT_VALID: 'You can only transfer a ticket that hasn’t been used.',
  TRANSFER_NOT_ALLOWED: 'This event doesn’t allow ticket transfers.',
  TRANSFER_EVENT_CLOSED:
    'This date ended or was canceled: the ticket can no longer be transferred.',
  TRANSFER_TOO_LATE: 'The deadline to transfer this ticket has passed.',
  TRANSFER_NOT_RECEIVED:
    'This ticket didn’t come from someone else: there is no one to give it back to.',
  REFUND_NOT_IN_POLICY: 'Under this event’s policy, canceling now has no refund.',
  REFUND_ORDER_NOT_PAID: 'Only a paid order can be refunded.',
  REFUND_WHOLE_ORDER_ONLY: 'The refund covers the whole order, not a single ticket.',
  REFUND_ALREADY_REQUESTED: 'The refund was already requested or completed.',
  REFUND_TICKET_USED: 'A ticket in this order was already used and can’t be refunded.',
  REFUND_AMOUNT_UNAVAILABLE: 'Could not calculate the refund. Contact Support, in Settings.',
};
