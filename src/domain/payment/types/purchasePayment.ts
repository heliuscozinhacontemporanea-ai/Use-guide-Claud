/** O cartão lido virou um código de uso único, ou o motivo de não virar (nulo: o campo já mostra o erro). */
export type CardTokenResult = { tokenId: string } | { message: string | null };

/** Como terminou a etapa do banco: o QR do Pix ou a confirmação de que quem paga é a dona do cartão. */
export type BankStepResult =
  | { state: 'done'; paymentIntentId: string }
  /** Fechou o QR sem pagar: a compra continua guardada. */
  | { state: 'left' }
  | { state: 'failed'; code: string | null };
