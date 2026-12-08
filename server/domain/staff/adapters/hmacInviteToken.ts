import crypto from 'node:crypto';
import { StaffError } from '../errors/staffError';
import type { InviteTokenPort } from '../ports/inviteTokenPort';

const MIN_KEY_LENGTH = 32;

/** Chave lida na primeira chamada (§2.2): sem ela, convites respondem 503 e o servidor sobe. */
function inviteKey(): string {
  const key = process.env.STAFF_INVITE_TOKEN_KEY?.trim();
  if (!key || key.length < MIN_KEY_LENGTH) {
    throw new StaffError('STAFF_UNAVAILABLE', 'Convites da equipe indisponíveis.');
  }
  return key;
}

/** 256 bits aleatórios no link; só o HMAC-SHA-256 é gravado (§7.7). */
export class HmacInviteToken implements InviteTokenPort {
  issue(): { token: string; tokenHash: string } {
    const token = crypto.randomBytes(32).toString('base64url');
    return { token, tokenHash: this.hash(token) };
  }

  hash(token: string): string {
    return crypto.createHmac('sha256', inviteKey()).update(`staff-invite:${token}`).digest('hex');
  }
}
