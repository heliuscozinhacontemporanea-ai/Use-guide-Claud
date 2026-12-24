const CPF = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;

/**
 * Razão social para mostrar a quem compra. O nome empresarial de MEI antigo termina com o CPF do titular
 * ("Maria Souza 12345678909"), que é dado Restrito e não pode aparecer (AGENTS.md §7.6).
 */
export function publicLegalName(name: string | null | undefined): string | null {
  const clean = (name ?? '').replace(CPF, ' ').replace(/\s+/g, ' ').trim();
  return clean || null;
}
