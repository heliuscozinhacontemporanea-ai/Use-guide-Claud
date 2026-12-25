import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { EmailUnavailableError } from '../errors/emailErrors';
import type { EmailSenderPort } from '../ports/emailPorts';
import type { EmailMessage } from '../types/emailTypes';

/**
 * Caixa de entrada do desenvolvimento local (AGENTS.md §2.2, item 6): grava cada e-mail em
 * `EMAIL_DEV_DIR`, sem enviar nada. Recusa funcionar em produção.
 */
export class LocalFileEmailSenderAdapter implements EmailSenderPort {
  constructor(private readonly env: NodeJS.ProcessEnv = process.env) {}

  isConfigured(): boolean {
    return this.env.NODE_ENV !== 'production' && Boolean(this.env.EMAIL_DEV_DIR?.trim());
  }

  async send(message: EmailMessage): Promise<void> {
    if (!this.isConfigured()) throw new EmailUnavailableError('EMAIL_DEV_DIR só no teste local');
    const folder = path.resolve(String(this.env.EMAIL_DEV_DIR));
    await mkdir(folder, { recursive: true });
    const file = path.join(folder, `${Date.now()}-${message.sender}-${randomUUID()}`);
    await writeFile(`${file}.html`, message.html, 'utf8');
    await writeFile(
      `${file}.json`,
      JSON.stringify({ to: message.to, subject: message.subject, text: message.text }),
      'utf8'
    );
  }
}
