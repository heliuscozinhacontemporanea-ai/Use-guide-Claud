import { z } from 'zod';

// Mensagens são chaves de tradução do console (AGENTS.md §12.5): a tela mostra `t(message)`. As regras
// repetem as do servidor só para avisar antes de enviar; quem decide é o servidor.

const email = z
  .string()
  .trim()
  .min(1, 'validation.required')
  .max(254, 'validation.email')
  .email('validation.email');

export const staffSignInSchema = z.object({
  email,
  password: z.string().min(1, 'validation.required').max(4096, 'validation.password'),
});
export type StaffSignInForm = z.infer<typeof staffSignInSchema>;

export const staffForgotPasswordSchema = z.object({ email });
export type StaffForgotPasswordForm = z.infer<typeof staffForgotPasswordSchema>;

/** Mesmo formato do servidor (`STAFF_DISPLAY_NAME_PATTERN`): começa por letra; letras, espaço, ponto, apóstrofo e hífen. */
const DISPLAY_NAME = /^\p{L}[\p{L} .'-]*$/u;

export const staffInviteNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'validation.name')
    .max(40, 'validation.name')
    .regex(DISPLAY_NAME, 'validation.name'),
});
export type StaffInviteNameForm = z.infer<typeof staffInviteNameSchema>;

/** Senha da equipe (CV2, decisão 4): pelo menos 12 caracteres e diferente do e-mail. */
export const STAFF_PASSWORD_MIN = 12;

export function isPasswordDifferentFromEmail(password: string, workEmail: string | null): boolean {
  if (!workEmail) return true;
  return password.trim().toLowerCase() !== workEmail.trim().toLowerCase();
}

export function staffPasswordSchema(workEmail: string | null) {
  return z.object({
    password: z
      .string()
      .min(STAFF_PASSWORD_MIN, 'validation.password')
      .max(4096, 'validation.password')
      .refine(
        (password) => isPasswordDifferentFromEmail(password, workEmail),
        'validation.password'
      ),
  });
}
export type StaffPasswordForm = { password: string };

export const staffCodeSchema = z.object({ code: z.string().regex(/^\d{6}$/, 'validation.code') });
export type StaffCodeForm = z.infer<typeof staffCodeSchema>;

/** Celular em E.164 (só no emulador local, onde a segunda etapa é por SMS). */
export const staffPhoneSchema = z.object({
  phone: z
    .string()
    .transform((value) => value.replace(/[\s().-]/g, ''))
    .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, 'errors.INVALID_PHONE')),
});
export type StaffPhoneForm = z.input<typeof staffPhoneSchema>;

/**
 * @ de uma conta do app (D21): 3 a 30 caracteres a–z, 0–9, ponto e sublinhado, sem ponto no início,
 * no fim ou repetido. O console não carrega o domínio de usuários (o app inteiro viria junto).
 */
const USERNAME = /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9._]{3,30}$/;

export const staffDeclaredUsernameSchema = z
  .string()
  .transform((value) => value.trim().replace(/^@/, '').toLowerCase())
  .pipe(z.string().regex(USERNAME, 'accounts.invalid'));

/** Até 20 contas declaradas (`STAFF_DECLARED_ACCOUNTS_MAX` no servidor). */
export const STAFF_DECLARED_ACCOUNTS_MAX = 20;
