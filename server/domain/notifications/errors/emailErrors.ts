/** Envio de e-mail sem configuração ou fora do ar; a rota responde 503 (AGENTS.md §2.2, item 5). */
export class EmailUnavailableError extends Error {
  readonly code = 'EMAIL_UNAVAILABLE';
  constructor(reason: string) {
    super(`Envio de e-mail indisponível: ${reason}`);
    this.name = 'EmailUnavailableError';
  }
}

/** O provedor recusou esta mensagem; tentar de novo dá o mesmo resultado. */
export class EmailRejectedError extends Error {
  readonly code = 'EMAIL_REJECTED';
  constructor(status: number) {
    super(`E-mail recusado pelo provedor (${status}).`);
    this.name = 'EmailRejectedError';
  }
}
