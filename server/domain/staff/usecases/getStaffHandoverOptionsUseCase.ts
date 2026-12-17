import { getStaffHandoverService } from '../factory';
import type { StaffHandoverOptions, StaffHandoverSubject } from '../services/staffHandoverService';
import type { StaffActor } from '../types/staffTypes';

/** Grupos que precisam de dono novo e quem pode passar a cuidar deles (EQ3b, EQ3c, EQ11b, EQ5b). */
export function getStaffHandoverOptionsUseCase(
  actor: StaffActor,
  subject: StaffHandoverSubject
): Promise<StaffHandoverOptions> {
  return getStaffHandoverService().options(actor, subject);
}
