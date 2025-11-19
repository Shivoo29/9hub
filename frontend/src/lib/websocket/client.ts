import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../stores/authStore';

class WebSocketClient {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(): Socket | null {
    if (this.socket?.connected) {
      return this.socket;
    }

    const token = useAuthStore.getState().accessToken;
    if (!token) {
      console.warn('Cannot connect to WebSocket: No auth token');
      return null;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

    this.socket = io(apiUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: this.reconnectDelay,
      reconnectionAttempts: this.maxReconnectAttempts,
    });

    this.setupEventHandlers();

    return this.socket;
  }

  private setupEventHandlers() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('WebSocket connected', { socketId: this.socket?.id });
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected', { reason });
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error', { error: error.message });
      this.reconnectAttempts++;

      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('Max reconnection attempts reached');
        this.disconnect();
      }
    });

    this.socket.on('error', (error) => {
      console.error('WebSocket error', { error });
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.reconnectAttempts = 0;
    }
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Subscribe to mining request updates
  subscribeMiningRequest(requestId: string) {
    if (!this.socket?.connected) {
      console.warn('Cannot subscribe: Socket not connected');
      return;
    }

    this.socket.emit('subscribe:mining-request', requestId);
  }

  // Unsubscribe from mining request updates
  unsubscribeMiningRequest(requestId: string) {
    if (!this.socket?.connected) return;
    this.socket.emit('unsubscribe:mining-request', requestId);
  }

  // Subscribe to community updates
  subscribeCommunity(communityId: string) {
    if (!this.socket?.connected) {
      console.warn('Cannot subscribe: Socket not connected');
      return;
    }

    this.socket.emit('subscribe:community', communityId);
  }

  // Unsubscribe from community updates
  unsubscribeCommunity(communityId: string) {
    if (!this.socket?.connected) return;
    this.socket.emit('unsubscribe:community', communityId);
  }

  // Event listeners
  onMiningUpdate(callback: (data: any) => void) {
    if (!this.socket) return;
    this.socket.on('mining:update', callback);
  }

  onMiningStatusChange(callback: (data: any) => void) {
    if (!this.socket) return;
    this.socket.on('mining:status-change', callback);
  }

  onCommunityUpdate(callback: (data: any) => void) {
    if (!this.socket) return;
    this.socket.on('community:update', callback);
  }

  onNotification(callback: (data: any) => void) {
    if (!this.socket) return;
    this.socket.on('notification', callback);
  }

  onSubscribed(callback: (data: any) => void) {
    if (!this.socket) return;
    this.socket.on('subscribed', callback);
  }

  onUnsubscribed(callback: (data: any) => void) {
    if (!this.socket) return;
    this.socket.on('unsubscribed', callback);
  }

  // Remove event listeners
  offMiningUpdate(callback?: (data: any) => void) {
    if (!this.socket) return;
    this.socket.off('mining:update', callback);
  }

  offMiningStatusChange(callback?: (data: any) => void) {
    if (!this.socket) return;
    this.socket.off('mining:status-change', callback);
  }

  offCommunityUpdate(callback?: (data: any) => void) {
    if (!this.socket) return;
    this.socket.off('community:update', callback);
  }

  offNotification(callback?: (data: any) => void) {
    if (!this.socket) return;
    this.socket.off('notification', callback);
  }
}

// Singleton instance
let websocketClient: WebSocketClient | null = null;

export function getWebSocketClient(): WebSocketClient {
  if (!websocketClient) {
    websocketClient = new WebSocketClient();
  }
  return websocketClient;
}

export function disconnectWebSocket() {
  if (websocketClient) {
    websocketClient.disconnect();
    websocketClient = null;
  }
}
