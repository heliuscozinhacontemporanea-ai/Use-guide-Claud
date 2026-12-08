import { getStaffMemberService } from '../factory';

/** Nome de exibição por uid, para listas e para a Auditoria; quem saiu fica sem nome. */
export function getStaffMemberNamesUseCase(
  uids: readonly string[]
): Promise<Map<string, string | null>> {
  return getStaffMemberService().namesOf(uids);
}
