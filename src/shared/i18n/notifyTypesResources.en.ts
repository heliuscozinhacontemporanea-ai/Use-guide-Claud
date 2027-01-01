import type { NotificationTypeTexts } from './notifyTypesResources';

export const notifyTypesEn: NotificationTypeTexts = {
  terms_updated_partner: {
    title: 'The partner terms have changed',
    body: 'The changes take effect 15 days after this notice. Tap to read and accept the new version.',
  },
  terms_updated_buyer: {
    title: 'The terms of use have changed',
    body: 'The changes take effect 15 days after this notice. Tap to read.',
  },
  gate_staff_invited: {
    title: 'Invitation to the gate',
    body: '{{business}} invited you to check people in at {{event}}.',
    bodyGeneric: 'You got an invitation to work the gate of an event.',
  },
  promoter_invited: {
    title: 'Invitation to promote',
    body: '{{business}} wants you to promote {{event}}. See how much you earn.',
    bodyGeneric: 'You got an invitation to promote an event.',
  },
  promoter_accepted: {
    title: 'Promoter accepted',
    body: '{{username}} agreed to promote {{event}}.',
    bodyGeneric: 'A promoter accepted your invitation.',
  },
  promoter_declined: {
    title: 'Invitation declined',
    body: '{{username}} declined to promote {{event}}.',
    bodyGeneric: 'An invitation to promote was declined.',
  },
  courtesy_received: {
    title: 'You got a ticket',
    body: '{{business}} invited you to {{event}}. The ticket is in your wallet.',
    bodyGeneric: 'A complimentary ticket is in your wallet.',
  },
  courtesy_canceled: {
    title: 'Complimentary ticket canceled',
    body: 'The complimentary ticket for {{event}} was canceled by the organizer.',
    bodyGeneric: 'A complimentary ticket of yours was canceled by the organizer.',
  },
  courtesy_link_accepted: {
    title: 'Invite accepted',
    body: '{{username}} got the complimentary ticket from your invite link.',
    bodyGeneric: 'The complimentary ticket from your invite link was received.',
  },
  ticket_received: {
    title: 'You got a ticket',
    body: 'A ticket for {{event}} is in your wallet.',
    bodyGeneric: 'A new ticket is in your wallet.',
  },
  ticket_returned: {
    title: 'Ticket returned',
    body: 'The ticket for {{event}} is back in your wallet.',
    bodyGeneric: 'A ticket is back in your wallet.',
  },
  ticket_return_requested: {
    title: 'Someone asked for a ticket back',
    body: 'The person who bought the ticket for {{event}} says it was sent to the wrong person. Return it or answer by {{due}}.',
    bodyGeneric:
      'The person who bought a ticket you received is asking for it back. Return it or answer by {{due}}.',
  },
  ticket_returned_by_team: {
    title: 'The ticket left your account',
    body: 'The ticket for {{event}} went back to the buyer. Tap to see the support case.',
    bodyGeneric: 'A ticket went back to the buyer. Tap to see the support case.',
  },
  case_reply: {
    title: 'Support replied',
    body: 'You have a reply about {{event}}. Tap to read it.',
    bodyGeneric: 'You have a reply from support. Tap to read it.',
  },
  purchase_refunded_app_failure: {
    title: 'We refunded the full amount',
    body: 'We had a failure with {{event}} and canceled the purchase. {{amount}} is going back to you, fees included.',
    bodyGeneric:
      'We had a failure and canceled the purchase. {{amount}} is going back to you, fees included.',
  },
  sale_refunded_app_failure: {
    title: 'Sale canceled due to an app failure',
    body: 'A purchase for {{event}} was refunded because of our failure. You pay no penalty, and the spot is back on sale.',
    bodyGeneric:
      'A sale was refunded because of our failure. You pay no penalty, and the spot is back on sale.',
  },
  purchase_canceled_by_team: {
    title: 'Purchase canceled and refunded',
    body: 'The Use Guide team refunded {{amount}} and canceled the purchase for {{event}}.',
    bodyGeneric: 'The Use Guide team refunded {{amount}} and canceled one of your purchases.',
  },
  sale_canceled_by_team: {
    title: 'Sale canceled and refunded',
    body: 'The Use Guide team canceled a purchase for {{event}} and refunded the buyer. You pay no penalty, and the spot is back on sale.',
    bodyGeneric:
      'The Use Guide team canceled a sale and refunded the buyer. You pay no penalty, and the spot is back on sale.',
  },
  ticket_link_accepted: {
    title: 'Ticket delivered',
    body: '{{username}} got the ticket you sent.',
    bodyGeneric: 'The ticket you sent was received.',
  },
  ticket_qr_replaced: {
    title: 'QR code replaced',
    body: 'The previous QR code and code no longer work. If this wasn’t you, contact us.',
  },
  event_canceled: {
    title: 'Event canceled',
    body: '{{event}} was canceled. Your refund is on its way.',
    bodyGeneric: 'One of your events was canceled. Your refund is on its way.',
  },
  event_postponed: {
    title: 'Event has a new date',
    body: '{{event}} moved to {{date}}. Your ticket is valid on the new date. If you can’t go, ask for a refund within 7 days.',
    bodyGeneric:
      'One of your events moved to {{date}}. Your ticket is valid on the new date. If you can’t go, ask for a refund within 7 days.',
  },
  booking_canceled: {
    title: 'Booking canceled',
    body: 'The partner canceled {{offer}}. {{amount}} is going back to you.',
    bodyGeneric: 'The partner canceled one of your bookings. {{amount}} is going back to you.',
  },
  booking_rescheduled: {
    title: 'Booking has a new date',
    body: '{{offer}} moved to {{date}}. Your booking is valid on the new date. If you can’t go, cancel within 7 days and get everything back.',
    bodyGeneric:
      'One of your bookings moved to {{date}}. It is valid on the new date. If you can’t go, cancel within 7 days and get everything back.',
  },
  booking_provider_arrived: {
    title: '{{business}} has arrived',
    titleGeneric: 'Your guide has arrived',
    body: 'They’re waiting for you at the meeting point. Show the security code.',
  },
  booking_no_show_marked: {
    title: 'Marked as no-show',
    body: '{{business}} marked that you didn’t show up. If you were there, tell us in Purchases.',
    bodyGeneric:
      'The provider marked that you didn’t show up. If you were there, tell us in Purchases.',
  },
  booking_absence_in_review: {
    title: 'We’re looking into it',
    body: '{{business}} says they were there. We’ll get back to you within 5 days.',
    bodyGeneric: 'The provider says they were there. We’ll get back to you within 5 days.',
  },
  booking_absence_refunded_buyer: {
    title: 'Refund on its way',
    body: 'You’ll get back what you paid, including the fees.',
  },
  booking_confirmation_asked: {
    title: 'Did everything go well?',
    body: 'Let us know in Purchases whether the service happened, within 72 hours.',
  },
  sale_ticket: {
    title: 'New sale',
    body_one: '{{count}} ticket sold.',
    body_other: '{{count}} tickets sold.',
  },
  sale_booking: {
    title: 'New booking',
    body_one: '{{offer}} for {{count}} person.',
    body_other: '{{offer}} for {{count}} people.',
  },
  sale_claim_opened: {
    title: 'A customer opened a complaint',
    body: 'The money from this sale is held until a decision, within 5 days.',
  },
  booking_absence_reported: {
    title: 'Customer says you didn’t show up',
    body: 'Reply within 2 hours in your panel’s bookings. Without a reply, the customer is refunded and the 20% fine applies.',
  },
  booking_absence_refunded_partner: {
    title: 'Customer refunded',
    body: 'There was no reply in time. The customer was refunded and the 20% fine applies.',
  },
  booking_confirmation_denied: {
    title: 'A customer opened a complaint',
    body: 'The customer said the service didn’t happen. The money is held until a decision, within 5 days.',
  },
  booking_confirmation_refunded_partner: {
    title: 'Customer refunded',
    body: 'Arrival wasn’t confirmed with the code and the customer said the service didn’t happen.',
  },
  booking_confirmation_expired_partner: {
    title: 'Customer refunded',
    body: 'Arrival wasn’t confirmed with the code and the customer didn’t reply within 72 hours.',
  },
  partner_day_summary: {
    title: 'Tomorrow’s schedule · {{business}}',
    titleGeneric: 'Tomorrow’s schedule',
    body: '{{summary}}. Tap to see tomorrow’s schedule.',
    tours_one: '{{count}} tour',
    tours_other: '{{count}} tours',
    transfers_one: '{{count}} transfer',
    transfers_other: '{{count}} transfers',
    rentals_one: '{{count}} rental',
    rentals_other: '{{count}} rentals',
    entries_one: '{{count}} entry',
    entries_other: '{{count}} entries',
    events_one: '{{count}} event',
    events_other: '{{count}} events',
    people_one: '{{count}} person',
    people_other: '{{count}} people',
    tickets_one: '{{count}} ticket',
    tickets_other: '{{count}} tickets',
    withDetail: '{{part}} ({{detail}})',
  },
  partner_slot_soon: {
    title: '{{offer}} at {{time}}',
    body_one: '{{count}} person confirmed · meeting point: {{meetingPoint}}. Tap for check-in.',
    body_other: '{{count}} people confirmed · meeting point: {{meetingPoint}}. Tap for check-in.',
    bodyGeneric_one: '{{count}} person confirmed. Tap for check-in.',
    bodyGeneric_other: '{{count}} people confirmed. Tap for check-in.',
  },
  partner_rental_day: {
    title: 'Rental pickups today',
    body_one: '{{offer}}: {{count}} pickup at {{time}}. Tap to see the bookings.',
    body_other: '{{offer}}: {{count}} pickups from {{time}}. Tap to see the bookings.',
  },
  partner_gate_soon: {
    title: '{{event}} at {{time}}',
    body_one: 'The gate opens at {{gateTime}} · {{count}} ticket. Tap to open the gate.',
    body_other: 'The gate opens at {{gateTime}} · {{count}} tickets. Tap to open the gate.',
  },
  partner_entries_soon: {
    title: '{{offer}} from {{time}}',
    body_one: 'The gate opens at {{gateTime}} · {{count}} entry. Tap to open the gate.',
    body_other: 'The gate opens at {{gateTime}} · {{count}} entries. Tap to open the gate.',
  },
  review_received: {
    title: 'New review',
    body_one: '{{user}} gave {{item}} {{count}} star.',
    body_other: '{{user}} gave {{item}} {{count}} stars.',
  },
  review_updated: {
    title: 'Review updated',
    body_one: '{{user}} changed their rating of {{item}} to {{count}} star.',
    body_other: '{{user}} changed their rating of {{item}} to {{count}} stars.',
  },
  plan_expiring: {
    title: 'Your plan is ending soon',
    body_one: 'The plan for {{listing}} ends in {{count}} day. Renew to keep the badge.',
    body_other: 'The plan for {{listing}} ends in {{count}} days. Renew to keep the badge.',
  },
  listing_claim_approved: {
    title: 'Listing approved',
    body: '{{listing}} is now yours. See what’s missing to sell in your dashboard.',
  },
  listing_claim_rejected: {
    title: 'Request declined',
    body: 'Your request to claim {{listing}} was declined. See the reason in your dashboard.',
  },
  listing_claim_returned: {
    title: 'Listing returned to Use Guide',
    body: '{{listing}} went back to Use Guide. Contact support if you have questions.',
  },
  plan_renewal_failed: {
    title: 'We couldn’t renew your plan',
    body: 'The card was declined. Update your payment method to keep the badge.',
  },
  sale_daily_digest: {
    title: 'Today’s sales',
    body_one: '{{count}} sale or booking today. See the details in your panel.',
    body_other: '{{count}} sales or bookings today. See the details in your panel.',
  },
  purchase_ticket_paid: {
    title: 'Purchase confirmed',
    body_one: 'Your ticket for {{event}} is in Tickets.',
    body_other: 'Your {{count}} tickets for {{event}} are in Tickets.',
  },
  purchase_booking_paid: {
    title: 'Booking confirmed',
    body: '{{offer}}, {{date}}. The security code appears on the day.',
  },
  purchase_waiting_tickets: {
    title_one: 'Your ticket is held until {{until}}',
    title_other: 'Your tickets are held until {{until}}',
    body_one: '{{event}} · {{count}} ticket. Tap to finish paying.',
    body_other: '{{event}} · {{count}} tickets. Tap to finish paying.',
    bodyGeneric: 'Tap to finish paying.',
  },
  purchase_waiting_booking: {
    title: 'Your booking is held until {{until}}',
    body: '{{offer}}. Tap to finish paying.',
    bodyGeneric: 'Tap to finish paying.',
  },
  purchase_expired: {
    title: 'Purchase not completed',
    body: 'Payment for {{offer}} didn’t arrive in time, so the spot was released. You can buy again.',
    bodyGeneric: 'Payment didn’t arrive in time, so the spot was released. You can buy again.',
  },
  purchase_late_refund: {
    title: 'Your payment arrived too late',
    body: 'A refund of {{amount}} for {{offer}} has been requested and will go back to the same payment method.',
    bodyGeneric:
      'A refund of {{amount}} has been requested and will go back to the same payment method.',
  },
  purchase_unmatched_refund: {
    title: 'Payment returned',
    body: 'We received an amount that wasn’t for your {{offer}} purchase and returned {{amount}} to the same payment method.',
    bodyGeneric:
      'We received an amount that wasn’t for this purchase and returned {{amount}} to the same payment method.',
  },
  refund_refused: {
    title: 'Your bank declined the refund',
    body: 'The {{amount}} for {{offer}} came back to Use Guide. Tap to tell us where to send it by Pix.',
    bodyGeneric:
      'Your {{amount}} refund came back to Use Guide. Tap to tell us where to send it by Pix.',
  },
  refund_pix_key_again: {
    title: 'We need another Pix key',
    body: 'The key you gave doesn’t exist or isn’t in your name. Tap to give another one and get {{amount}} for {{offer}}.',
    bodyGeneric:
      'The key you gave doesn’t exist or isn’t in your name. Tap to give another one and get {{amount}}.',
  },
  refund_pix_sent: {
    title: 'Refund paid by Pix',
    body: '{{amount}} for {{offer}} went to the key you gave.',
    bodyGeneric: '{{amount}} went to the key you gave.',
  },
  refund_accepted: {
    title: 'Your refund went through',
    body: 'We sent {{amount}} for {{offer}} again and the bank accepted it. No Pix key is needed anymore.',
    bodyGeneric: 'We sent {{amount}} again and the bank accepted it. No Pix key is needed anymore.',
  },
  purchase_disputed: {
    title: 'Purchase in dispute',
    body: '{{offer}}: you or the cardholder disputed this purchase with the bank. It is on hold until the decision.',
    bodyGeneric:
      'You or the cardholder disputed this purchase with the bank. It is on hold until the decision.',
  },
  purchase_dispute_kept: {
    title: 'Your purchase is valid again',
    body: 'The bank closed the dispute about {{offer}}. Everything is as it was.',
    bodyGeneric: 'The bank closed the dispute. Everything is as it was.',
  },
  purchase_dispute_returned: {
    title: 'The bank refunded your purchase',
    body: '{{amount}} for {{offer}} came back through the bank, and the purchase was closed.',
    bodyGeneric: '{{amount}} came back through the bank, and the purchase was closed.',
  },
  sale_disputed: {
    title: 'Sale disputed with the bank',
    body: '{{offer}} · {{amount}}. See what happens now.',
    bodyGeneric: '{{amount}}. See what happens now.',
  },
  sale_dispute_won: {
    title: 'The bank decided in your favor',
    body: 'The sale of {{offer}} is valid again, and the {{amount}} are yours.',
    bodyGeneric: 'The sale is valid again, and the {{amount}} are yours.',
  },
  sale_dispute_penalty: {
    title: 'Penalty for a canceled date',
    body: 'The bank upheld the sale of {{offer}}. Because you canceled the date, the 20% penalty, {{amount}}, was charged.',
    bodyGeneric:
      'The bank upheld the sale. Because you canceled the date, the 20% penalty, {{amount}}, was charged.',
  },
  sale_dispute_covered: {
    title: 'Use Guide covered the disputed sale',
    body: 'The {{amount}} for {{offer}} are still yours: the visit was on record.',
    bodyGeneric: 'The {{amount}} are still yours: the visit was on record.',
  },
  sale_dispute_lost: {
    title: 'Dispute lost',
    body: 'The {{amount}} for {{offer}} went back to the buyer. Tap to see the sale.',
    bodyGeneric: 'The {{amount}} went back to the buyer. Tap to see the sale.',
  },
  account_due_document: {
    title: 'Send a missing document by {{day}}',
    body: 'Without it, {{business}} stops selling. Tap to send it.',
    bodyGeneric: 'Without it, sales stop. Tap to send it.',
  },
  account_due_bank: {
    title: 'Add your bank account by {{day}}',
    body: 'Without it, {{business}} stops selling. Tap to add it.',
    bodyGeneric: 'Without it, sales stop. Tap to add it.',
  },
  account_due_details: {
    title: 'Complete your account by {{day}}',
    body: 'Otherwise, {{business}} stops selling. Tap to complete it.',
    bodyGeneric: 'Otherwise, sales stop. Tap to complete it.',
  },
  deposit_refused: {
    title: 'Deposit declined by the bank',
    body: '{{amount}}. Fix your bank account to get paid.',
  },
  payout_refused: {
    title: 'Your payout is on hold',
    body: '{{amount}}. Your payout account details are incomplete. Tap to complete them.',
  },
  payout_pix_key: {
    title: 'We need your Pix key',
    body: 'Your sale of {{offer}} will be paid by Pix: {{amount}}. Tap to give us the key.',
    bodyGeneric: 'One of your sales will be paid by Pix: {{amount}}. Tap to give us the key.',
  },
  payout_pix_key_again: {
    title: 'We need another Pix key',
    body: 'The key you gave us doesn’t exist or isn’t in your company’s name. Tap to give us another one and receive {{amount}} from {{offer}}.',
    bodyGeneric:
      'The key you gave us doesn’t exist or isn’t in your company’s name. Tap to give us another one and receive {{amount}}.',
  },
  payout_pix_sent: {
    title: 'Sale paid by Pix',
    body: '{{amount}} from {{offer}} went to the key you gave us.',
    bodyGeneric: '{{amount}} went to the key you gave us.',
  },
  ticket_reminder_day: {
    title: 'Your event is tomorrow',
    body: '{{event}}, {{date}}. The security code appears from midnight.',
  },
  ticket_reminder_soon: {
    title: 'Starting soon',
    body: '{{event}} starts in less than 2 hours. Your ticket is in Tickets.',
  },
  booking_reminder_day: {
    title: 'Your booking is tomorrow',
    body: '{{offer}}, {{date}}. The security code appears from midnight.',
  },
  booking_reminder_soon: {
    title: 'Almost time',
    body: '{{offer}} starts in less than 2 hours. The security code is in Bookings.',
  },
  review_request: {
    title: 'How was it?',
    body: 'Tell us how {{offer}} went. Your review helps other travelers.',
    bodyGeneric: 'Tell us how it went. Your review helps other travelers.',
  },
  review_reply_received: {
    title: 'Someone replied to your review',
    body: '{{business}} replied to what you wrote.',
    bodyGeneric: 'The business replied to what you wrote.',
  },
  review_report_decided: {
    title: 'We reviewed your report',
    body: 'Thanks for letting us know. The review is complete.',
  },
  account_username_changed: {
    title: 'Your @ changed',
    body: 'You’re now {{username}}. If this wasn’t you, contact us.',
  },
  admin_message: {
    title: '{{title}}',
    body: '{{message}}',
  },
};
