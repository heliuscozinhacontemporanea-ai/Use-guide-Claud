// Apresentação e cadastro de parceiro (V1/V2, aprovados em 2026-11-09). Tom neutro: taxas, prazos e
// planos ficam nos termos do parceiro.
import {
  type PartnerSignupDetailsTranslation,
  partnerSignupDetailsPtBR,
} from './partnerSignupDetailsResources';
import {
  type PartnerSignupErrorsTranslation,
  partnerSignupErrorsPtBR,
} from './partnerSignupErrorResources';

export interface PartnerSignupTranslation {
  details: PartnerSignupDetailsTranslation;
  errors: PartnerSignupErrorsTranslation;
  yes: string;
  no: string;
  presentation: {
    title: string;
    subtitle: string;
    visibilityTitle: string;
    visibilityText: string;
    paymentTitle: string;
    paymentText: string;
    panelTitle: string;
    panelText: string;
    trustTitle: string;
    trustText: string;
    start: string;
    footnote: string;
  };
  categories: {
    hotel: string;
    restaurant: string;
    sight: string;
    tour: string;
    transfer: string;
    rental: string;
    producer: string;
  };
  step2: {
    instagramPlaceholder: string;
    booking: string;
    bookingPlaceholder: string;
  };
  step1: {
    question: string;
    lockedCategory: string;
  };
}

export const partnerSignupPtBR: PartnerSignupTranslation = {
  details: partnerSignupDetailsPtBR,
  errors: partnerSignupErrorsPtBR,
  yes: 'Sim',
  no: 'Não',
  presentation: {
    title: 'Seu negócio no Use Guide',
    subtitle:
      'Um guia feito para quem viaja, com espaço para você mostrar o que tem de melhor e atender bem do começo ao fim.',
    visibilityTitle: 'Visto por quem está viajando',
    visibilityText: 'Seu negócio no guia, na busca e no mapa, em português, inglês e francês.',
    paymentTitle: 'Vendas com pagamento seguro',
    paymentText: 'Pix ou cartão pelo app, com confirmação automática para você e para o cliente.',
    panelTitle: 'Tudo num só painel',
    panelText: 'Agenda, portaria, avaliações e relatórios, no celular.',
    trustTitle: 'Confiança para quem compra',
    trustText: 'Estabelecimentos verificados mostram ao viajante que podem contar com você.',
    start: 'Começar cadastro',
    footnote: 'O cadastro é rápido, e o painel mostra cada passo até você começar a vender.',
  },
  categories: {
    hotel: 'Hospedagem',
    restaurant: 'Restaurante',
    sight: 'Atração',
    tour: 'Passeios',
    transfer: 'Translados',
    rental: 'Aluguéis',
    producer: 'Eventos',
  },
  step2: {
    instagramPlaceholder: '@seunegocio',
    booking: 'Link de reserva',
    bookingPlaceholder: 'Seu anúncio em sites de reserva',
  },
  step1: {
    question: 'O que você oferece?',
    lockedCategory: 'A categoria não muda depois do cadastro.',
  },
};
