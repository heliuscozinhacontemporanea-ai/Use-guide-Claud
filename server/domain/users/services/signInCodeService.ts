import { SignInError } from '../errors/signInError';
import type { SignInCodeStorePort, SignInIdentityPort } from '../ports/signInPorts';
import type {
  IssuedSignInCode,
  SignedInAccount,
  SignInCodeCheck,
  SignInCodeRecord,
} from '../types/signInCode';
import type { SignInCodeSigner } from '../utils/signInCodeSigner';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const CODE_LIFE_MS = 10 * MINUTE_MS;
const MAX_ERRORS = 5;
const MAX_PER_HOUR = 5;
/** Segura quem repete os 5 da hora o dia todo, para encher a caixa de outra pessoa. */
const MAX_PER_DAY = 15;

const EMPTY: SignInCodeRecord = { requests: [], pending: null };

/** Entrada com código por e-mail (D56, AGENTS.md §7.7). O e-mail chega aqui já em minúsculas. */
export class SignInCodeService {
  constructor(
    private readonly store: SignInCodeStorePort,
    private readonly identity: SignInIdentityPort,
    private readonly signer: SignInCodeSigner,
    private readonly newId: () => string,
    private readonly now: () => number = Date.now
  ) {}

  /** Não consulta a conta: a resposta e o tempo são os mesmos com ou sem ela. */
  async issue(email: string): Promise<IssuedSignInCode> {
    const now = this.now();
    const emailId = this.signer.emailId(email);
    const requestId = this.newId();
    const code = this.signer.newCode();
    const deviceToken = this.signer.newDeviceToken();
    const pending = {
      requestId,
      codeMac: this.signer.codeMac(emailId, requestId, code),
      deviceMac: this.signer.deviceMac(emailId, deviceToken),
      expiresAt: now + CODE_LIFE_MS,
      errors: 0,
    };
    const accepted = await this.store.update(emailId, (current) => {
      const requests = (current?.requests ?? []).filter((at) => now - at < 24 * HOUR_MS);
      const lastHour = requests.filter((at) => now - at < HOUR_MS);
      if (lastHour.length >= MAX_PER_HOUR || requests.length >= MAX_PER_DAY) {
        return { next: { requests, pending: current?.pending ?? null }, result: false };
      }
      return { next: { requests: [...requests, now], pending }, result: true };
    });
    if (!accepted) throw new SignInError('SIGN_IN_CODE_LIMIT');
    return { requestId, code, deviceToken, expiresAt: new Date(pending.expiresAt).toISOString() };
  }

  /** O e-mail não saiu: o pedido não conta no limite. */
  async withdraw(email: string, requestId: string): Promise<void> {
    await this.store.update(this.signer.emailId(email), (current) => {
      if (current?.pending?.requestId !== requestId) {
        return { next: current ?? EMPTY, result: null };
      }
      return { next: { requests: current.requests.slice(0, -1), pending: null }, result: null };
    });
  }

  async enter(input: {
    email: string;
    code: string;
    deviceToken: string;
  }): Promise<Exclude<SignInCodeCheck, { status: 'ok' }> | ({ status: 'ok' } & SignedInAccount)> {
    const check = await this.check(input);
    return check.status === 'ok'
      ? { ...check, ...(await this.identity.enter(input.email)) }
      : check;
  }

  private check(input: {
    email: string;
    code: string;
    deviceToken: string;
  }): Promise<SignInCodeCheck> {
    const now = this.now();
    const emailId = this.signer.emailId(input.email);
    const deviceMac = this.signer.deviceMac(emailId, input.deviceToken);
    return this.store.update<SignInCodeCheck>(emailId, (current) => {
      const { requests, pending } = current ?? EMPTY;
      // Outro aparelho não gasta as tentativas de quem pediu o código.
      if (
        !pending ||
        pending.expiresAt <= now ||
        !this.signer.matches(pending.deviceMac, deviceMac)
      ) {
        return { next: current ?? EMPTY, result: { status: 'expired' } };
      }
      const codeMac = this.signer.codeMac(emailId, pending.requestId, input.code);
      if (this.signer.matches(pending.codeMac, codeMac)) {
        return { next: { requests, pending: null }, result: { status: 'ok' } };
      }
      const errors = pending.errors + 1;
      return errors >= MAX_ERRORS
        ? { next: { requests, pending: null }, result: { status: 'exhausted' } }
        : {
            next: { requests, pending: { ...pending, errors } },
            result: { status: 'wrong', attemptsLeft: MAX_ERRORS - errors },
          };
    });
  }
}
