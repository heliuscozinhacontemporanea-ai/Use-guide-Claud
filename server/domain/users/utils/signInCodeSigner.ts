import crypto from 'crypto';
import { SignInError } from '../errors/signInError';

const SECRET_ENV = 'SIGN_IN_CODE_SECRET';
const MIN_SECRET_LENGTH = 32;
const CODE_LENGTH = 6;
const DEVICE_TOKEN_BYTES = 32;

/**
 * Código de entrada (AGENTS.md §7.7): sorteio e HMAC-SHA-256 com a chave do Secret Manager. Trocar a
 * chave só invalida os códigos dos últimos 10 minutos.
 */
export class SignInCodeSigner {
  constructor(private readonly env: NodeJS.ProcessEnv = process.env) {}

  newCode(): string {
    return String(crypto.randomInt(10 ** CODE_LENGTH)).padStart(CODE_LENGTH, '0');
  }

  newDeviceToken(): string {
    return crypto.randomBytes(DEVICE_TOKEN_BYTES).toString('base64url');
  }

  /** ID do documento do e-mail: o endereço nunca aparece num caminho (§7.7). */
  emailId(email: string): string {
    return this.mac('email', email);
  }

  deviceMac(emailId: string, deviceToken: string): string {
    return this.mac('device', emailId, deviceToken);
  }

  codeMac(emailId: string, requestId: string, code: string): string {
    return this.mac('code', emailId, requestId, code);
  }

  matches(expected: string, received: string): boolean {
    const a = Buffer.from(expected);
    const b = Buffer.from(received);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  private mac(...parts: string[]): string {
    const secret = this.env[SECRET_ENV]?.trim();
    if (!secret || secret.length < MIN_SECRET_LENGTH) {
      console.error({ domain: 'users', operation: 'signInCode.sign' }, `${SECRET_ENV} ausente`);
      throw new SignInError('SIGN_IN_CODE_UNAVAILABLE');
    }
    return crypto.createHmac('sha256', secret).update(parts.join('\n')).digest('base64url');
  }
}
