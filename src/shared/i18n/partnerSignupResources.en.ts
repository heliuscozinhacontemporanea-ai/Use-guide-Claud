import { partnerSignupDetailsEn } from './partnerSignupDetailsResources.en';
import { partnerSignupErrorsEn } from './partnerSignupErrorResources.en';
import type { PartnerSignupTranslation } from './partnerSignupResources';

export const partnerSignupEn: PartnerSignupTranslation = {
  details: partnerSignupDetailsEn,
  errors: partnerSignupErrorsEn,
  yes: 'Yes',
  no: 'No',
  presentation: {
    title: 'Your business on Use Guide',
    subtitle:
      'A guide made for travelers, with room for you to show your best and serve them well from start to finish.',
    visibilityTitle: 'Seen by people on the road',
    visibilityText:
      'Your business in the guide, search and map, in Portuguese, English and French.',
    paymentTitle: 'Sales with secure payment',
    paymentText: 'Pix or card in the app, with automatic confirmation for you and the customer.',
    panelTitle: 'Everything in one dashboard',
    panelText: 'Schedule, check-in, reviews and reports, on your phone.',
    trustTitle: 'Trust for buyers',
    trustText: 'Verified businesses show travelers they can count on you.',
    start: 'Start sign-up',
    footnote: 'Sign-up is quick, and the dashboard shows every step until you start selling.',
  },
  categories: {
    hotel: 'Lodging',
    restaurant: 'Restaurant',
    sight: 'Attraction',
    tour: 'Tours',
    transfer: 'Transfers',
    rental: 'Rentals',
    producer: 'Events',
  },
  step2: {
    instagramPlaceholder: '@yourbusiness',
    booking: 'Booking link',
    bookingPlaceholder: 'Your listing on booking sites',
  },
  step1: {
    question: 'What do you offer?',
    lockedCategory: 'The category cannot change after sign-up.',
  },
};
