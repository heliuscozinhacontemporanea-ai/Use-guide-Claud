import { Router } from 'express';
import { verifyAuthToken } from '../../../infrastructure/auth/authMiddleware';
import { PaymentDisputeController } from './paymentDisputeController';

export const paymentDisputeRouter = Router();
paymentDisputeRouter.get('/mine', verifyAuthToken, PaymentDisputeController.listMine);
