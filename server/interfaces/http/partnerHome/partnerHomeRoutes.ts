import { Router } from 'express';
import { verifyAuthToken } from '../../../infrastructure/auth/authMiddleware';
import { PartnerHomeController } from './partnerHomeController';
import { PartnerListingController } from './partnerListingController';

const router = Router();

router.get('/', verifyAuthToken, PartnerHomeController.get);
router.get('/segments', verifyAuthToken, PartnerHomeController.getSegments);
router.put('/cards', verifyAuthToken, PartnerHomeController.saveCards);
router.put('/tour', verifyAuthToken, PartnerHomeController.recordTour);
router.get('/agenda', verifyAuthToken, PartnerHomeController.getAgenda);
router.get('/catalog', verifyAuthToken, PartnerHomeController.getCatalog);
router.post('/listings/:itemId/publish', verifyAuthToken, PartnerListingController.publish);
router.get('/earnings', verifyAuthToken, PartnerHomeController.getEarnings);
router.get('/reports', verifyAuthToken, PartnerHomeController.getReports);
router.get('/events/:eventId/sales', verifyAuthToken, PartnerHomeController.getEventSales);
router.get('/events/:eventId/orders', verifyAuthToken, PartnerHomeController.listEventOrders);
router.get(
  '/events/:eventId/sessions/:occurrenceId/entries',
  verifyAuthToken,
  PartnerHomeController.listSessionEntries
);

export default router;
