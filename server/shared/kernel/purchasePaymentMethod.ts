/** Como a compra foi paga (classe Interna, §7.6); os dados do cartão ficam só no Stripe. */
export type PurchasePaymentMethod = 'card' | 'pix' | 'other';
