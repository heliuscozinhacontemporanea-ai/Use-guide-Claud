import {
  getIdTokenUseCase,
  logoutUseCase,
  reauthenticateUseCase,
  reauthenticateWithGoogleUseCase,
} from '../../../auth';
import { userAdapter } from '../../factory';

/** Como a pessoa provou que é ela. `code`: a sessão acabou de ser aberta de novo com o código do e-mail. */
export type DeletionProof =
  { method: 'password'; password: string } | { method: 'google' } | { method: 'code' };

/** Excluir a conta exige login recente; o servidor confere a hora dele. */
export async function deleteCurrentUserUseCase(email: string, proof: DeletionProof): Promise<void> {
  if (proof.method === 'password') await reauthenticateUseCase(email, proof.password);
  if (proof.method === 'google') await reauthenticateWithGoogleUseCase();
  await getIdTokenUseCase(true);
  await userAdapter.deleteCurrentUser();
  await logoutUseCase().catch(() => {});
}
