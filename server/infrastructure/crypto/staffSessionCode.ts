import { createHash } from 'node:crypto';

/**
 * Código curto da entrada da pessoa da equipe, para agrupar na Auditoria as ações de um mesmo login
 * (D44, decisão 5 da fase 0b). Não é segredo nem dá acesso: só correlaciona. Muda a cada entrada, inclusive
 * quando a segunda etapa é pedida de novo, porque o `auth_time` do token muda.
 */
export function staffSessionCode(uid: string, authTime: number): string {
  return createHash('sha256').update(`${uid}:${authTime}`).digest('hex').slice(0, 16);
}
