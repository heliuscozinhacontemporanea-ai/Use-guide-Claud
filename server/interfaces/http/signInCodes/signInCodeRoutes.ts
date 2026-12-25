import { Router } from 'express';
import { rateLimitByIp } from '../../../infrastructure/http/rateLimitByIp';
import { SignInCodeController } from './signInCodeController';

const TEN_MINUTES = 10 * 60_000;

export const signInCodeRouter = Router();

// Muita gente entra pela mesma internet num evento: o limite por e-mail e por código é o que segura.
signInCodeRouter.post(
  '/',
  rateLimitByIp('sign-in-code', 30, TEN_MINUTES),
  SignInCodeController.request
);
signInCodeRouter.post(
  '/confirm',
  rateLimitByIp('sign-in-code-confirm', 60, TEN_MINUTES),
  SignInCodeController.confirm
);
