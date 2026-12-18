import type { ConsoleMe } from '../types/staffConsole';

/**
 * A pessoa tem alguma destas permissões, como o servidor calculou em `/me`. Só decide o que aparece:
 * quem autoriza cada leitura e escrita é o servidor (§7.3).
 */
export function staffCan(me: ConsoleMe, ...permissions: string[]): boolean {
  return permissions.some((permission) => me.permissions.includes(permission));
}

/**
 * Cuida de todos os grupos: o Administrador de acesso e o Responsável trocam o dono e veem os grupos sem
 * quem cuida (D46). Só esse papel tem `org.manage`, e o Responsável tem todas as permissões; um teste
 * confere isso com os papéis do servidor.
 */
export function staffManagesAllGroups(me: ConsoleMe): boolean {
  return staffCan(me, 'org.manage');
}
