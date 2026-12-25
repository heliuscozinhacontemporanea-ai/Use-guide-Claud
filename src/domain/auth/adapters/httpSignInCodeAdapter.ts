import { readApiData } from '../../../shared/infrastructure/firebase/apiResponse';
import { firebaseApiFetch } from '../../../shared/infrastructure/firebase/firebaseApiFetch';
import type { SignInCodeAnswer, SignInCodePort } from '../ports/signInCodePort';
import type { SignInCodeRequest } from '../types/auth';

async function post<T>(path: string, body: object): Promise<T> {
  return readApiData<T>(
    await firebaseApiFetch(`/api/sign-in-codes${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  );
}

export class HttpSignInCodeAdapter implements SignInCodePort {
  async request(email: string, locale: string): Promise<SignInCodeRequest> {
    return { email, ...(await post<Omit<SignInCodeRequest, 'email'>>('', { email, locale })) };
  }

  confirm({ email, deviceToken }: SignInCodeRequest, code: string): Promise<SignInCodeAnswer> {
    return post('/confirm', { email, deviceToken, code });
  }
}
