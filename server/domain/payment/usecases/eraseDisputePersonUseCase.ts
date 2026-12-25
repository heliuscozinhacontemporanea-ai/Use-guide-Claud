import { disputeService } from '../factory';

export function eraseDisputePersonUseCase(uid: string): Promise<void> {
  return disputeService.erasePerson(uid);
}
