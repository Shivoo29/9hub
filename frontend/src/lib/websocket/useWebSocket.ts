import { useEffect, useRef, useCallback } from 'react';
import { getWebSocketClient } from './client';
import { useAuthStore } from '../stores/authStore';

interface UseWebSocketOptions {
  enabled?: boolean;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: any) => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const { enabled = true, onConnect, onDisconnect, onError } = options;
  const isAuthenticated = useAuthStore((state) => !!state.accessToken);
  const wsClient = useRef(getWebSocketClient());
  const isConnecting = useRef(false);

  useEffect(() => {
    if (!enabled || !isAuthenticated || isConnecting.current) {
      return;
    }

    isConnecting.current = true;
    const socket = wsClient.current.connect();

    if (socket) {
      socket.on('connect', () => {
        console.log('WebSocket connected');
        onConnect?.();
      });

      socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
        onDisconnect?.();
      });

      socket.on('connect_error', (error) => {
        console.error('WebSocket connection error', error);
        onError?.(error);
      });
    }

    return () => {
      isConnecting.current = false;
      // Don't disconnect on unmount, keep the connection alive
      // Only disconnect when user logs out
    };
  }, [enabled, isAuthenticated, onConnect, onDisconnect, onError]);

  return wsClient.current;
}

export function useMiningUpdates(requestId: string | null, onUpdate: (data: any) => void) {
  const wsClient = useRef(getWebSocketClient());

  useEffect(() => {
    if (!requestId) return;

    const ws = wsClient.current;
    const socket = ws.getSocket();

    if (!socket?.connected) {
      console.warn('WebSocket not connected, cannot subscribe to mining updates');
      return;
    }

    // Subscribe to mining request
    ws.subscribeMiningRequest(requestId);

    // Set up event listeners
    const handleUpdate = (data: any) => {
      if (data.requestId === requestId) {
        onUpdate(data);
      }
    };

    const handleStatusChange = (data: any) => {
      if (data.requestId === requestId) {
        onUpdate(data);
      }
    };

    ws.onMiningUpdate(handleUpdate);
    ws.onMiningStatusChange(handleStatusChange);

    // Cleanup
    return () => {
      ws.unsubscribeMiningRequest(requestId);
      ws.offMiningUpdate(handleUpdate);
      ws.offMiningStatusChange(handleStatusChange);
    };
  }, [requestId, onUpdate]);
}

export function useCommunityUpdates(communityId: string | null, onUpdate: (data: any) => void) {
  const wsClient = useRef(getWebSocketClient());

  useEffect(() => {
    if (!communityId) return;

    const ws = wsClient.current;
    const socket = ws.getSocket();

    if (!socket?.connected) {
      console.warn('WebSocket not connected, cannot subscribe to community updates');
      return;
    }

    // Subscribe to community
    ws.subscribeCommunity(communityId);

    // Set up event listener
    const handleUpdate = (data: any) => {
      if (data.communityId === communityId) {
        onUpdate(data);
      }
    };

    ws.onCommunityUpdate(handleUpdate);

    // Cleanup
    return () => {
      ws.unsubscribeCommunity(communityId);
      ws.offCommunityUpdate(handleUpdate);
    };
  }, [communityId, onUpdate]);
}

export function useNotifications(onNotification: (notification: any) => void) {
  const wsClient = useRef(getWebSocketClient());

  useEffect(() => {
    const ws = wsClient.current;
    const socket = ws.getSocket();

    if (!socket?.connected) {
      return;
    }

    ws.onNotification(onNotification);

    return () => {
      ws.offNotification(onNotification);
    };
  }, [onNotification]);
}
