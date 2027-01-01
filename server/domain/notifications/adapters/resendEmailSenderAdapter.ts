import { SUPPORT_EMAIL } from '../../../shared/kernel/company';
import { EmailRejectedError, EmailUnavailableError } from '../errors/emailErrors';
import type { EmailSenderPort } from '../ports/emailPorts';
import type { EmailMessage, EmailSenderName } from '../types/emailTypes';

const ENDPOINT = 'https://api.resend.com/emails';
const TIMEOUT_MS = 10_000;

const FROM: Record<EmailSenderName, string> = {
  purchases: 'Use Guide <compras@useguide.com.br>',
  signIn: 'Use Guide <entrar@useguide.com.br>',
};

/** Resend (D56, item 2) por HTTP, sem SDK. Referência: https://resend.com/docs/api-reference/emails/send-email */
export class ResendEmailSenderAdapter implements EmailSenderPort {
  constructor(
    private readonly env: NodeJS.ProcessEnv = process.env,
    private readonly request: typeof fetch = fetch
  ) {}

  isConfigured(): boolean {
    return Boolean(this.env.RESEND_API_KEY?.trim());
  }

  async send(message: EmailMessage): Promise<void> {
    const key = this.env.RESEND_API_KEY?.trim();
    if (!key) throw new EmailUnavailableError('RESEND_API_KEY ausente');
    let response: Response;
    try {
      response = await this.request(ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': message.idempotencyKey,
          // Sem User-Agent, o Resend responde 403.
          'User-Agent': 'UseGuide/1.0',
        },
        body: JSON.stringify({
          from: FROM[message.sender],
          to: [message.to],
          reply_to: SUPPORT_EMAIL,
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new EmailUnavailableError(error instanceof Error ? error.name : 'rede');
    }
    if (response.ok) return;
    // 400 e 422: esta mensagem nunca vai passar. O resto (chave, domínio, limite, queda) pode voltar.
    if (response.status === 400 || response.status === 422) {
      throw new EmailRejectedError(response.status);
    }
    throw new EmailUnavailableError(`status ${response.status}`);
  }
}
