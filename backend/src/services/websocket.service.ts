import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { config } from '../config';
import { verifyToken } from '../utils/jwt';
import logger from '../utils/logger';
import prisma from '../lib/prisma';

export class WebSocketService {
  private io: Server;

  constructor(httpServer: HttpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: config.cors.origin,
        credentials: true,
      },
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    this.setupMiddleware();
    this.setupEventHandlers();

    logger.info('WebSocket server initialized');
  }

  private setupMiddleware() {
    // Authentication middleware
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

        if (!token) {
          return next(new Error('Authentication token required'));
        }

        const payload = verifyToken(token);

        // Verify user exists and is verified
        const user = await prisma.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, email: true, username: true, isVerified: true },
        });

        if (!user || !user.isVerified) {
          return next(new Error('User not found or not verified'));
        }

        // Attach user to socket
        (socket as any).user = user;

        logger.info(`WebSocket authenticated: ${user.email}`, { socketId: socket.id });
        next();
      } catch (error) {
        logger.error('WebSocket authentication failed', { error });
        next(new Error('Authentication failed'));
      }
    });
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: Socket) => {
      const user = (socket as any).user;
      logger.info('Client connected', { userId: user.id, socketId: socket.id });

      // Join user's personal room
      socket.join(`user:${user.id}`);

      // Subscribe to mining request updates
      socket.on('subscribe:mining-request', async (requestId: string) => {
        try {
          // Verify user has access to this mining request
          const request = await prisma.miningRequest.findFirst({
            where: {
              id: requestId,
              OR: [
                { requesterId: user.id },
                { community: { members: { some: { userId: user.id } } } },
              ],
            },
          });

          if (!request) {
            socket.emit('error', { message: 'Mining request not found or access denied' });
            return;
          }

          socket.join(`mining:${requestId}`);
          logger.info(`User subscribed to mining request`, {
            userId: user.id,
            requestId,
            socketId: socket.id
          });

          socket.emit('subscribed', { requestId });
        } catch (error) {
          logger.error('Failed to subscribe to mining request', { error, requestId });
          socket.emit('error', { message: 'Subscription failed' });
        }
      });

      // Unsubscribe from mining request updates
      socket.on('unsubscribe:mining-request', (requestId: string) => {
        socket.leave(`mining:${requestId}`);
        logger.info(`User unsubscribed from mining request`, {
          userId: user.id,
          requestId,
          socketId: socket.id
        });
        socket.emit('unsubscribed', { requestId });
      });

      // Subscribe to community updates
      socket.on('subscribe:community', async (communityId: string) => {
        try {
          // Verify user is member of this community
          const membership = await prisma.communityMember.findUnique({
            where: {
              userId_communityId: {
                userId: user.id,
                communityId,
              },
            },
          });

          if (!membership) {
            socket.emit('error', { message: 'Not a member of this community' });
            return;
          }

          socket.join(`community:${communityId}`);
          logger.info(`User subscribed to community`, {
            userId: user.id,
            communityId,
            socketId: socket.id
          });

          socket.emit('subscribed', { communityId });
        } catch (error) {
          logger.error('Failed to subscribe to community', { error, communityId });
          socket.emit('error', { message: 'Subscription failed' });
        }
      });

      // Unsubscribe from community updates
      socket.on('unsubscribe:community', (communityId: string) => {
        socket.leave(`community:${communityId}`);
        logger.info(`User unsubscribed from community`, {
          userId: user.id,
          communityId,
          socketId: socket.id
        });
        socket.emit('unsubscribed', { communityId });
      });

      // Disconnect handler
      socket.on('disconnect', (reason) => {
        logger.info('Client disconnected', {
          userId: user.id,
          socketId: socket.id,
          reason
        });
      });

      // Error handler
      socket.on('error', (error) => {
        logger.error('Socket error', {
          userId: user.id,
          socketId: socket.id,
          error
        });
      });
    });
  }

  // Emit mining request update to all subscribed clients
  public emitMiningUpdate(requestId: string, data: any) {
    this.io.to(`mining:${requestId}`).emit('mining:update', {
      requestId,
      data,
      timestamp: new Date().toISOString(),
    });

    logger.debug('Emitted mining update', { requestId });
  }

  // Emit mining request status change
  public emitMiningStatusChange(requestId: string, status: string, data?: any) {
    this.io.to(`mining:${requestId}`).emit('mining:status-change', {
      requestId,
      status,
      data,
      timestamp: new Date().toISOString(),
    });

    logger.info('Emitted mining status change', { requestId, status });
  }

  // Emit community update to all members
  public emitCommunityUpdate(communityId: string, data: any) {
    this.io.to(`community:${communityId}`).emit('community:update', {
      communityId,
      data,
      timestamp: new Date().toISOString(),
    });

    logger.debug('Emitted community update', { communityId });
  }

  // Emit notification to specific user
  public emitUserNotification(userId: string, notification: any) {
    this.io.to(`user:${userId}`).emit('notification', {
      ...notification,
      timestamp: new Date().toISOString(),
    });

    logger.debug('Emitted user notification', { userId });
  }

  // Get connected clients count
  public getConnectedClientsCount(): number {
    return this.io.sockets.sockets.size;
  }

  // Get clients in a room
  public async getClientsInRoom(room: string): Promise<number> {
    const sockets = await this.io.in(room).fetchSockets();
    return sockets.length;
  }

  public getServer(): Server {
    return this.io;
  }
}

let websocketService: WebSocketService | null = null;

export function initWebSocketService(httpServer: HttpServer): WebSocketService {
  if (!websocketService) {
    websocketService = new WebSocketService(httpServer);
  }
  return websocketService;
}

export function getWebSocketService(): WebSocketService {
  if (!websocketService) {
    throw new Error('WebSocket service not initialized');
  }
  return websocketService;
}
