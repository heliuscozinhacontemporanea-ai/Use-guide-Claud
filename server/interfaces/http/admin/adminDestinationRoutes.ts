import { Router } from 'express';
import { verifyAdminToken } from '../../../infrastructure/auth/authMiddleware';
import { AdminDestinationController } from './adminDestinationController';

const router = Router();

router.put('/:slug/photo', verifyAdminToken, AdminDestinationController.setPhoto);
router.delete('/:slug/photo', verifyAdminToken, AdminDestinationController.resetPhoto);

export default router;
