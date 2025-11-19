import { Request, Response, NextFunction } from 'express';
import miningService from '../services/mining.service';
import { getWebSocketService } from '../services/websocket.service';
import logger from '../utils/logger';

export class MiningController {
  async createRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const { communityId, cryptocurrency, requestedHashrate, durationMinutes } = req.body;

      const request = await miningService.createMiningRequest(req.user.id, {
        communityId,
        cryptocurrency,
        requestedHashrate: BigInt(requestedHashrate),
        durationMinutes,
      });

      logger.info('Mining request created', {
        requestId: request.id,
        userId: req.user.id,
        communityId,
      });

      // Emit WebSocket event to user and community
      try {
        const ws = getWebSocketService();
        ws.emitUserNotification(req.user.id, {
          type: 'mining_request_created',
          message: 'Mining request created successfully',
          requestId: request.id,
        });
        ws.emitCommunityUpdate(communityId, {
          type: 'new_mining_request',
          request,
        });
      } catch (wsError) {
        logger.warn('Failed to emit WebSocket event', { wsError });
      }

      res.status(201).json({
        status: 'success',
        data: { request },
      });
    } catch (error) {
      next(error);
    }
  }

  async getRequests(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const result = await miningService.getMiningRequests(req.user.id, req.query);

      res.status(200).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const request = await miningService.getMiningRequest(req.params.id, req.user.id);

      res.status(200).json({
        status: 'success',
        data: { request },
      });
    } catch (error) {
      next(error);
    }
  }

  async startRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const request = await miningService.startMiningRequest(req.params.id, req.user.id);

      logger.info('Mining request started', {
        requestId: request.id,
        userId: req.user.id,
      });

      // Emit WebSocket event
      try {
        const ws = getWebSocketService();
        ws.emitMiningStatusChange(request.id, 'active', request);
        ws.emitUserNotification(req.user.id, {
          type: 'mining_started',
          message: 'Mining session started',
          requestId: request.id,
        });
      } catch (wsError) {
        logger.warn('Failed to emit WebSocket event', { wsError });
      }

      res.status(200).json({
        status: 'success',
        data: { request },
      });
    } catch (error) {
      next(error);
    }
  }

  async stopRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const request = await miningService.stopMiningRequest(req.params.id, req.user.id);

      logger.info('Mining request stopped', {
        requestId: request.id,
        userId: req.user.id,
      });

      // Emit WebSocket event
      try {
        const ws = getWebSocketService();
        ws.emitMiningStatusChange(request.id, 'completed', request);
        ws.emitUserNotification(req.user.id, {
          type: 'mining_stopped',
          message: 'Mining session stopped',
          requestId: request.id,
        });
      } catch (wsError) {
        logger.warn('Failed to emit WebSocket event', { wsError });
      }

      res.status(200).json({
        status: 'success',
        data: { request },
      });
    } catch (error) {
      next(error);
    }
  }

  async getActiveRequests(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const requests = await miningService.getActiveMiningRequests(req.user.id);

      res.status(200).json({
        status: 'success',
        data: { requests },
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new MiningController();
