import { getStaffConsoleApi } from '../../factory';
import type { ConsoleMe } from '../../types/staffConsole';

/** A própria pessoa: permissões, primeiro acesso, contas declaradas e grupos. */
export function getConsoleMeUseCase(): Promise<ConsoleMe> {
  return getStaffConsoleApi().getMe();
}
