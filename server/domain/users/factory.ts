import { randomUUID } from 'crypto';
import { FirebaseSignInIdentity } from './adapters/firebaseSignInIdentity';
import { FirestoreSignInCodeStore } from './adapters/firestoreSignInCodeStore';
import { FirestoreUserAdapter } from './adapters/firestoreUserAdapter';
import { FirestoreUsernameAdapter } from './adapters/firestoreUsernameAdapter';
import { SignInCodeService } from './services/signInCodeService';
import { UsernameService } from './services/usernameService';
import { UserService } from './services/userService';
import { SignInCodeSigner } from './utils/signInCodeSigner';

const userAdapter = new FirestoreUserAdapter();
export const userService = new UserService(userAdapter);
export const usernameService = new UsernameService(new FirestoreUsernameAdapter());
export const signInCodeService = new SignInCodeService(
  new FirestoreSignInCodeStore(),
  new FirebaseSignInIdentity(),
  new SignInCodeSigner(),
  randomUUID
);
