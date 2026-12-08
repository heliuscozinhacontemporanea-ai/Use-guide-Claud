/**
 * Áreas da Auditoria que um papel lê com `audit.read.area`. Espelha os códigos da Auditoria sem importar
 * o domínio `audit` (o `staff` é folha, §5.4); a aplicação confere que os dois batem.
 */
export const STAFF_AUDIT_AREA_CODES = [
  'access',
  'support',
  'trust',
  'finance',
  'partners',
  'catalog',
  'communication',
  'privacy',
  'ops',
  'config',
] as const;

export type AuditAreaCode = (typeof STAFF_AUDIT_AREA_CODES)[number];
