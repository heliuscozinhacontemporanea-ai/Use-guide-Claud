/** Token opaco do convite (§7.7): ≥ 128 bits aleatórios; só o HMAC é guardado. */
export interface InviteTokenPort {
  issue(): { token: string; tokenHash: string };
  hash(token: string): string;
}
