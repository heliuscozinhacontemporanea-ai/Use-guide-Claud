import type { SignInCodeRequest, SignInCodeResult } from '../types/auth';

export type SignInCodeAnswer =
  | Exclude<SignInCodeResult, { status: 'ok' }>
  | { status: 'ok'; token: string; passwordRemoved: boolean };

export interface SignInCodePort {
  request(email: string, locale: string): Promise<SignInCodeRequest>;
  confirm(request: SignInCodeRequest, code: string): Promise<SignInCodeAnswer>;
}
