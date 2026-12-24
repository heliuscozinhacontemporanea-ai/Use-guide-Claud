import { FirebaseAuthAdapter } from './adapters/firebaseAuthAdapter';
import { HttpSignInCodeAdapter } from './adapters/httpSignInCodeAdapter';
import type { AuthPort } from './types/authPort';
import {
  createLoginWithEmailUseCase,
  createRegisterWithEmailUseCase,
  createLoginWithGoogleUseCase,
  createLogoutUseCase,
  createGetIdTokenUseCase,
  createGetCurrentAuthUserUseCase,
  createSubscribeToAuthStateUseCase,
  createResetPasswordUseCase,
  createVerifyPasswordResetCodeUseCase,
  createConfirmPasswordResetUseCase,
  createReauthenticateUseCase,
  createReauthenticateWithGoogleUseCase,
  createGetSignInMethodUseCase,
  createChangePasswordUseCase,
  createSendEmailVerificationUseCase,
  createRefreshEmailVerifiedUseCase,
  createApplyEmailVerificationCodeUseCase,
  createRequestSignInCodeUseCase,
  createEnterWithSignInCodeUseCase,
} from './application/usecases';

const authPort: AuthPort = new FirebaseAuthAdapter();
const signInCodes = new HttpSignInCodeAdapter();

export const loginWithEmailUseCase = createLoginWithEmailUseCase(authPort);
export const registerWithEmailUseCase = createRegisterWithEmailUseCase(authPort);
export const loginWithGoogleUseCase = createLoginWithGoogleUseCase(authPort);
export const logoutUseCase = createLogoutUseCase(authPort);
export const getIdTokenUseCase = createGetIdTokenUseCase(authPort);
export const getCurrentAuthUserUseCase = createGetCurrentAuthUserUseCase(authPort);
export const subscribeToAuthStateUseCase = createSubscribeToAuthStateUseCase(authPort);
export const resetPasswordUseCase = createResetPasswordUseCase(authPort);
export const verifyPasswordResetCodeUseCase = createVerifyPasswordResetCodeUseCase(authPort);
export const confirmPasswordResetUseCase = createConfirmPasswordResetUseCase(authPort);
export const reauthenticateUseCase = createReauthenticateUseCase(authPort);
export const reauthenticateWithGoogleUseCase = createReauthenticateWithGoogleUseCase(authPort);
export const getSignInMethodUseCase = createGetSignInMethodUseCase(authPort);
export const requestSignInCodeUseCase = createRequestSignInCodeUseCase(signInCodes);
export const enterWithSignInCodeUseCase = createEnterWithSignInCodeUseCase(signInCodes, authPort);
export const changePasswordUseCase = createChangePasswordUseCase(authPort);
export const sendEmailVerificationUseCase = createSendEmailVerificationUseCase(authPort);
export const refreshEmailVerifiedUseCase = createRefreshEmailVerifiedUseCase(authPort);
export const applyEmailVerificationCodeUseCase = createApplyEmailVerificationCodeUseCase(authPort);
