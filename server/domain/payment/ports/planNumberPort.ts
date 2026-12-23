export interface PlanNumberPort {
  /** Um número por contratação (§9.6): repetir a mesma tentativa devolve o mesmo, como a cobrança. */
  numberFor(itemId: string, attemptKey: string): Promise<string>;
}
