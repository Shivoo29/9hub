import { Request, Response, NextFunction } from 'express';
import communityService from '../services/community.service';
import logger from '../utils/logger';

export class CommunityController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const community = await communityService.create(req.user.id, req.body);

      logger.info('Community created', { communityId: community.id, userId: req.user.id });

      res.status(201).json({
        status: 'success',
        data: { community },
      });
    } catch (error) {
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await communityService.findAll(req.query);

      res.status(200).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const community = await communityService.findById(req.params.id);

      res.status(200).json({
        status: 'success',
        data: { community },
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const community = await communityService.update(
        req.params.id,
        req.user.id,
        req.body
      );

      logger.info('Community updated', { communityId: community.id, userId: req.user.id });

      res.status(200).json({
        status: 'success',
        data: { community },
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      await communityService.delete(req.params.id, req.user.id);

      logger.info('Community deleted', { communityId: req.params.id, userId: req.user.id });

      res.status(200).json({
        status: 'success',
        message: 'Community deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async join(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      await communityService.join(req.params.id, req.user.id);

      logger.info('User joined community', { communityId: req.params.id, userId: req.user.id });

      res.status(200).json({
        status: 'success',
        message: 'Joined community successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async leave(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      await communityService.leave(req.params.id, req.user.id);

      logger.info('User left community', { communityId: req.params.id, userId: req.user.id });

      res.status(200).json({
        status: 'success',
        message: 'Left community successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async getMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const members = await communityService.getMembers(req.params.id);

      res.status(200).json({
        status: 'success',
        data: { members },
      });
    } catch (error) {
      next(error);
    }
  }

  async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await communityService.getStats(req.params.id);

      res.status(200).json({
        status: 'success',
        data: { stats },
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new CommunityController();
