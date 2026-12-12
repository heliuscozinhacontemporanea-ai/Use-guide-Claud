import { getStaffSession } from '../../factory';

/** EN3: ativa a segunda etapa com o primeiro código; depois a pessoa entra de novo com ela. */
export function finishStaffAuthenticatorUseCase(code: string): Promise<void> {
  return getStaffSession().finishAuthenticator(code);
}
