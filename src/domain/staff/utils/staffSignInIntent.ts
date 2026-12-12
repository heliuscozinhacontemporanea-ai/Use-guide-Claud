import type { StaffSignInIntent } from '../types/staffSession';

/** Lê o estado do endereço da entrada sem confiar no formato (o histórico guarda o que quiser). */
export function readStaffSignInIntent(state: unknown): StaffSignInIntent {
  if (!state || typeof state !== 'object') return {};
  const { email, forgot } = state as Record<string, unknown>;
  return {
    ...(typeof email === 'string' && email.length <= 254 ? { email } : {}),
    ...(forgot === true ? { forgot: true } : {}),
  };
}
