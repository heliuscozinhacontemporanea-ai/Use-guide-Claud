import type { ConsoleMe } from '../types/staffConsole';

/**
 * A pessoa tem alguma destas permissões, como o servidor calculou em `/me`. Só decide o que aparece:
 * quem autoriza cada leitura e escrita é o servidor (§7.3).
 */
export function staffCan(me: ConsoleMe, ...permissions: string[]): boolean {
  return permissions.some((permission) => me.permissions.includes(permission));
}
