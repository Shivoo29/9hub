import { createServer } from 'http';
import { createApp } from './app';
import { config, validateConfig } from './config';
import logger from './utils/logger';
import { PrismaClient } from '@prisma/client';
import { initWebSocketService } from './services/websocket.service';

const prisma = new PrismaClient();

async function startServer() {
  try {
    // Validate configuration
    validateConfig();

    // Test database connection
    await prisma.$connect();
    logger.info('Database connected successfully');

    // Create Express app
    const app = createApp();

    // Create HTTP server
    const httpServer = createServer(app);

    // Initialize WebSocket service
    const websocketService = initWebSocketService(httpServer);
    logger.info('WebSocket service initialized', {
      connectedClients: websocketService.getConnectedClientsCount()
    });

    // Start server
    httpServer.listen(config.port, () => {
      logger.info(`Server started successfully`, {
        port: config.port,
        environment: config.nodeEnv,
        apiVersion: config.apiVersion,
      });
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`);

      httpServer.close(async () => {
        await prisma.$disconnect();
        logger.info('Server closed');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forced shutdown');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
}

startServer();
