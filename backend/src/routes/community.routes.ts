import { Router } from 'express';
import communityController from '../controllers/community.controller';
import { validateRequest, validateQuery } from '../middleware/validation.middleware';
import { authMiddleware, optionalAuth } from '../middleware/auth.middleware';
import {
  createCommunitySchema,
  updateCommunitySchema,
  listCommunitiesQuerySchema,
} from '../schemas/community.schemas';

const router = Router();

// Public routes (with optional auth)
router.get('/', optionalAuth, validateQuery(listCommunitiesQuerySchema), communityController.findAll);
router.get('/:id', optionalAuth, communityController.findById);
router.get('/:id/members', optionalAuth, communityController.getMembers);
router.get('/:id/stats', optionalAuth, communityController.getStats);

// Protected routes
router.post('/', authMiddleware, validateRequest(createCommunitySchema), communityController.create);
router.put('/:id', authMiddleware, validateRequest(updateCommunitySchema), communityController.update);
router.delete('/:id', authMiddleware, communityController.delete);
router.post('/:id/join', authMiddleware, communityController.join);
router.post('/:id/leave', authMiddleware, communityController.leave);

export default router;
