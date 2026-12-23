import { getCaseService } from '../factory';

export function writeCaseMessageUseCase(id: string, uid: string, text: string) {
  return getCaseService().write(id, uid, text);
}
