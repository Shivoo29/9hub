import { Router } from 'express';
import miningController from '../controllers/mining.controller';
import { validateRequest, validateQuery } from '../middleware/validation.middleware';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  createMiningRequestSchema,
  listMiningRequestsQuerySchema,
} from '../schemas/mining.schemas';

const router = Router();

// All mining routes require authentication
router.use(authMiddleware);

// Mining request routes
router.post('/', validateRequest(createMiningRequestSchema), miningController.createRequest);
router.get('/', validateQuery(listMiningRequestsQuerySchema), miningController.getRequests);
router.get('/active', miningController.getActiveRequests);
router.get('/:id', miningController.getRequest);
router.post('/:id/start', miningController.startRequest);
router.post('/:id/stop', miningController.stopRequest);

export default router;
